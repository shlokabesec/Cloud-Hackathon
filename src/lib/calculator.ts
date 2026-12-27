import { z } from "zod";
import { CLOUDWISE_CONFIG, IAAS_TIER_LIST, type IaasTierKey } from "../config/cloudwise.config";
import type {
  BreakEvenPoint,
  BreakEvenSummary,
  ElasticitySimulationResult,
  EstimateResponse,
  HourlySimulationPoint,
  MixedPlanOptimization,
  MixedPlanPoint,
  ModelCostBreakdown,
  RecommendationResult,
  ServiceModel,
  DeploymentModel,
  TriggeredRule,
  WorkloadInput,
} from "./types";

export const workloadSchema = z.object({
  name: z.string().trim().max(80).optional(),
  description: z.string().trim().max(400).optional(),
  users: z.coerce.number().int().min(1).max(1_000_000),
  hourlyRps: z
    .array(z.coerce.number().min(0).max(100_000))
    .length(24, "hourlyRps must contain exactly 24 hourly values (00:00–23:00)"),
  storageGb: z.coerce.number().min(0).max(1_000_000),
  dataOutGb: z.coerce.number().min(0).max(1_000_000),
  requiresOsControl: z.boolean(),
  mustStayOnCampus: z.boolean(),
  sharedConsortium: z.boolean().optional().default(false),
  preferredIaasTier: z
    .enum(["auto", "iaas-small", "iaas-medium", "iaas-large"])
    .optional()
    .default("auto"),
});

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatHourLabel(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

export function computeInstancesNeeded(
  rps: number,
  instanceCapacityRps: number,
  targetUtilisation = CLOUDWISE_CONFIG.targetUtilisation,
  minimumInstances = CLOUDWISE_CONFIG.minimumInstances
): number {
  const effectiveCapacity = instanceCapacityRps * targetUtilisation;
  const rawNeeded = effectiveCapacity > 0 ? Math.ceil(rps / effectiveCapacity) : minimumInstances;
  return Math.max(minimumInstances, rawNeeded);
}

/**
 * Simulates 24-hour elastic scaling with configured target utilisation, minimum
 * instances, and scale-up delay (new instances serve traffic from hour h + delay).
 */
export function simulateElasticity(
  hourlyRps: number[],
  instanceLabel: string,
  instanceCapacityRps: number,
  hourlyRateInr: number
): ElasticitySimulationResult {
  const { targetUtilisation, minimumInstances, scaleUpDelayHours, daysInMonth } =
    CLOUDWISE_CONFIG;

  const effectiveCapacityPerInstanceRps = round2(instanceCapacityRps * targetUtilisation);
  const needed = hourlyRps.map((rps) =>
    computeInstancesNeeded(rps, instanceCapacityRps, targetUtilisation, minimumInstances)
  );

  const peakInstances = Math.max(...needed, minimumInstances);
  const peakRps = Math.max(...hourlyRps, 0);
  const minRps = Math.min(...hourlyRps, 0);
  const avgRps = hourlyRps.reduce((sum, v) => sum + v, 0) / hourlyRps.length;
  const burstRatio = avgRps > 0 ? round2(peakRps / avgRps) : 1;

  const hourly: HourlySimulationPoint[] = hourlyRps.map((rps, hour) => {
    const neededInstances = needed[hour];
    // With scale-up delay d, capacity ordered at hour (h - d) is ready at hour h.
    // Immediate scale-down caps running instances at needed[hour].
    const delayedAvailable =
      scaleUpDelayHours <= 0
        ? neededInstances
        : hour < scaleUpDelayHours
          ? needed[0]
          : needed[hour - scaleUpDelayHours];
    const runningInstances = Math.min(neededInstances, delayedAvailable);
    const effectiveCapacityRps = round2(runningInstances * instanceCapacityRps * targetUtilisation);
    const rawCapacityRps = round2(runningInstances * instanceCapacityRps);
    const utilisationPct = rawCapacityRps > 0 ? round2((rps / rawCapacityRps) * 100) : 0;
    const isSlaBreach = runningInstances < neededInstances && rps > effectiveCapacityRps;
    const breachDeficitRps = isSlaBreach ? round2(rps - effectiveCapacityRps) : 0;

    return {
      hour,
      label: formatHourLabel(hour),
      rps: round2(rps),
      neededInstances,
      runningInstances,
      fixedPeakInstances: peakInstances,
      effectiveCapacityRps,
      rawCapacityRps,
      utilisationPct,
      isSlaBreach,
      breachDeficitRps,
      hourlyComputeInr: round2(neededInstances * hourlyRateInr),
      fixedHourlyComputeInr: round2(peakInstances * hourlyRateInr),
    };
  });

  const totalDailyElasticInstanceHours = needed.reduce((sum, n) => sum + n, 0);
  const totalDailyFixedInstanceHours = peakInstances * 24;
  const overProvisioningWastePct =
    totalDailyFixedInstanceHours > 0
      ? round2(
          ((totalDailyFixedInstanceHours - totalDailyElasticInstanceHours) /
            totalDailyFixedInstanceHours) *
            100
        )
      : 0;

  const elasticMonthlyComputeInr = round2(
    totalDailyElasticInstanceHours * hourlyRateInr * daysInMonth
  );
  const fixedPeakMonthlyComputeInr = round2(
    totalDailyFixedInstanceHours * hourlyRateInr * daysInMonth
  );
  const monthlySavingsByScalingInr = round2(
    fixedPeakMonthlyComputeInr - elasticMonthlyComputeInr
  );
  const slaBreachHours = hourly.filter((p) => p.isSlaBreach).map((p) => p.hour);

  return {
    instanceLabel,
    instanceCapacityRps,
    effectiveCapacityPerInstanceRps,
    hourlyRateInr,
    targetUtilisationPct: round2(targetUtilisation * 100),
    scaleUpDelayHours,
    minimumInstances,
    peakRps: round2(peakRps),
    avgRps: round2(avgRps),
    minRps: round2(minRps),
    burstRatio,
    peakInstances,
    totalDailyElasticInstanceHours,
    totalDailyFixedInstanceHours,
    overProvisioningWastePct,
    elasticMonthlyComputeInr,
    fixedPeakMonthlyComputeInr,
    monthlySavingsByScalingInr,
    slaBreachCount: slaBreachHours.length,
    slaBreachHours,
    hourly,
  };
}

/**
 * Computes optimal reserved + on-demand mixed IaaS plan across all tiers.
 * Searches r = 0..peakInstances reserved units to minimize 30-day total cost.
 */
export function optimizeMixedPlan(
  hourlyRps: number[],
  storageInr: number,
  transferInr: number,
  preferredTier: IaasTierKey | "auto" = "auto"
): MixedPlanOptimization {
  const { reservedDiscountRate, hoursInMonth } = CLOUDWISE_CONFIG.rateCard
    ? {
        reservedDiscountRate: CLOUDWISE_CONFIG.rateCard.reservedDiscountRate,
        hoursInMonth: CLOUDWISE_CONFIG.hoursInMonth,
      }
    : { reservedDiscountRate: 0.4, hoursInMonth: 720 };
  const daysInMonth = CLOUDWISE_CONFIG.daysInMonth;

  const tiersToCheck =
    preferredTier === "auto"
      ? IAAS_TIER_LIST
      : [CLOUDWISE_CONFIG.rateCard.iaasTiers[preferredTier]];

  const allTiersSummary: MixedPlanOptimization["allTiersSummary"] = [];
  let best: MixedPlanOptimization | null = null;

  for (const tier of IAAS_TIER_LIST) {
    const needed = hourlyRps.map((rps) =>
      computeInstancesNeeded(rps, tier.capacityRps)
    );
    const peak = Math.max(...needed, CLOUDWISE_CONFIG.minimumInstances);
    const reservedHourlyEffective = tier.hourlyRateInr * (1 - reservedDiscountRate);

    const curve: MixedPlanPoint[] = [];
    let tierBestPoint: MixedPlanPoint | null = null;

    for (let r = 0; r <= peak; r++) {
      const reservedComputeInr = round2(r * reservedHourlyEffective * hoursInMonth);
      const dailyBurstInstanceHours = needed.reduce(
        (sum, n) => sum + Math.max(0, n - r),
        0
      );
      const onDemandBurstComputeInr = round2(
        dailyBurstInstanceHours * tier.hourlyRateInr * daysInMonth
      );
      const totalMonthlyInr = round2(
        reservedComputeInr + onDemandBurstComputeInr + storageInr + transferInr
      );
      const point: MixedPlanPoint = {
        reservedCount: r,
        reservedComputeInr,
        onDemandBurstComputeInr,
        totalMonthlyInr,
      };
      curve.push(point);
      if (!tierBestPoint || point.totalMonthlyInr < tierBestPoint.totalMonthlyInr) {
        tierBestPoint = point;
      }
    }

    const bestPt = tierBestPoint!;
    allTiersSummary.push({
      tierId: tier.id,
      tierLabel: tier.label,
      optimalReserved: bestPt.reservedCount,
      totalMonthlyInr: bestPt.totalMonthlyInr,
    });

    if (tiersToCheck.some((t) => t.id === tier.id)) {
      const pureOnDemand = curve[0].totalMonthlyInr;
      const pureReserved = curve[curve.length - 1].totalMonthlyInr;
      const candidate: MixedPlanOptimization = {
        tierId: tier.id,
        tierLabel: tier.label,
        hourlyRateInr: tier.hourlyRateInr,
        reservedCount: bestPt.reservedCount,
        peakInstances: peak,
        reservedComputeInr: bestPt.reservedComputeInr,
        onDemandBurstComputeInr: bestPt.onDemandBurstComputeInr,
        storageInr,
        transferInr,
        totalMonthlyInr: bestPt.totalMonthlyInr,
        savingsVsOnDemandInr: round2(pureOnDemand - bestPt.totalMonthlyInr),
        savingsVsReservedInr: round2(pureReserved - bestPt.totalMonthlyInr),
        curve,
        allTiersSummary,
      };
      if (!best || candidate.totalMonthlyInr < best.totalMonthlyInr) {
        best = candidate;
      }
    }
  }

  return best!;
}

/**
 * Picks the lowest-cost IaaS VM size for on-demand elastic scaling (or honors user choice).
 */
export function selectIaasTier(
  hourlyRps: number[],
  preferredTier: IaasTierKey | "auto" = "auto"
): (typeof IAAS_TIER_LIST)[number] {
  if (preferredTier !== "auto") {
    return CLOUDWISE_CONFIG.rateCard.iaasTiers[preferredTier];
  }
  let bestTier = IAAS_TIER_LIST[0];
  let bestCost = Infinity;
  for (const tier of IAAS_TIER_LIST) {
    const sim = simulateElasticity(hourlyRps, tier.label, tier.capacityRps, tier.hourlyRateInr);
    if (sim.elasticMonthlyComputeInr < bestCost) {
      bestCost = sim.elasticMonthlyComputeInr;
      bestTier = tier;
    }
  }
  return bestTier;
}

/**
 * Calculates cumulative TCO over 60 months and exact break-even month where
 * On-Premise becomes cheaper than each cloud option.
 */
function buildBreakEvenAnalysis(
  onPremiseServers: number,
  monthlyTotals: {
    iaasOnDemand: number;
    iaasReserved: number;
    iaasMixed: number;
    paas: number;
    saas: number;
  }
): BreakEvenSummary {
  const { oneTimeCapexInr, monthlyPowerAndUpkeepInr } = CLOUDWISE_CONFIG.rateCard.onPremise;
  const totalCapex = round2(onPremiseServers * oneTimeCapexInr);
  const totalMonthlyUpkeep = round2(onPremiseServers * monthlyPowerAndUpkeepInr);

  const series: BreakEvenPoint[] = [];
  const crossoverMonths: BreakEvenSummary["crossoverMonths"] = {
    vsOnDemand: null,
    vsReserved: null,
    vsMixed: null,
    vsPaas: null,
    vsSaas: null,
  };

  for (let month = 1; month <= CLOUDWISE_CONFIG.breakEvenHorizonMonths; month++) {
    const onPremise = round2(totalCapex + totalMonthlyUpkeep * month);
    const iaasOnDemand = round2(monthlyTotals.iaasOnDemand * month);
    const iaasReserved = round2(monthlyTotals.iaasReserved * month);
    const iaasMixed = round2(monthlyTotals.iaasMixed * month);
    const paas = round2(monthlyTotals.paas * month);
    const saas = round2(monthlyTotals.saas * month);

    if (crossoverMonths.vsOnDemand === null && onPremise <= iaasOnDemand) {
      crossoverMonths.vsOnDemand = month;
    }
    if (crossoverMonths.vsReserved === null && onPremise <= iaasReserved) {
      crossoverMonths.vsReserved = month;
    }
    if (crossoverMonths.vsMixed === null && onPremise <= iaasMixed) {
      crossoverMonths.vsMixed = month;
    }
    if (crossoverMonths.vsPaas === null && onPremise <= paas) {
      crossoverMonths.vsPaas = month;
    }
    if (crossoverMonths.vsSaas === null && onPremise <= saas) {
      crossoverMonths.vsSaas = month;
    }

    series.push({
      month,
      onPremise,
      iaasOnDemand,
      iaasReserved,
      iaasMixed,
      paas,
      saas,
    });
  }

  return {
    onPremiseServers,
    oneTimeCapexInr: totalCapex,
    monthlyUpkeepInr: totalMonthlyUpkeep,
    crossoverMonths,
    series,
  };
}

/**
 * Transparent rule-based recommendation engine mirrored verbatim on /how-we-decide.
 */
function buildRecommendation(
  input: WorkloadInput,
  selectedTierLabel: string,
  selectedTierId: IaasTierKey,
  elasticity: ElasticitySimulationResult,
  costs: ModelCostBreakdown[]
): RecommendationResult {
  const th = CLOUDWISE_CONFIG.recommendationThresholds;
  const byId = Object.fromEntries(costs.map((c) => [c.id, c])) as Record<
    ModelCostBreakdown["id"],
    ModelCostBreakdown
  >;

  const rulesTriggered: TriggeredRule[] = [];

  // Deployment model rules (priority order: Private -> Hybrid -> Community -> Public)
  const rD1 =
    input.mustStayOnCampus &&
    input.users <= th.privateCloudMaxUsers &&
    elasticity.peakRps <= th.privateCloudMaxPeakRps;
  const rD2 = input.mustStayOnCampus && !rD1;
  const rD3 = !input.mustStayOnCampus && Boolean(input.sharedConsortium);
  const rD4 = !input.mustStayOnCampus && !input.sharedConsortium;

  rulesTriggered.push(
    {
      id: "R-D1",
      category: "deployment",
      title: "Strict On-Campus Private Cloud",
      condition: `Data must stay on campus AND users ≤ ${th.privateCloudMaxUsers} AND peak ≤ ${th.privateCloudMaxPeakRps} req/s`,
      outcome: "Private Cloud",
      matched: rD1,
    },
    {
      id: "R-D2",
      category: "deployment",
      title: "On-Campus Residency with Burst Overflow",
      condition: `Data must stay on campus AND (users > ${th.privateCloudMaxUsers} OR peak > ${th.privateCloudMaxPeakRps} req/s)`,
      outcome: "Hybrid Cloud",
      matched: rD2,
    },
    {
      id: "R-D3",
      category: "deployment",
      title: "Shared Inter-College Consortium",
      condition: "Not restricted to one campus AND shared across partner institutions",
      outcome: "Community Cloud",
      matched: rD3,
    },
    {
      id: "R-D4",
      category: "deployment",
      title: "Elastic Pay-As-You-Go Default",
      condition: "No campus residency mandate AND single-organization workload",
      outcome: "Public Cloud",
      matched: rD4,
    }
  );

  let deploymentModel: DeploymentModel = "Public";
  const rationale: string[] = [];

  if (rD1) {
    deploymentModel = "Private";
    rationale.push(
      `Data must remain on campus, and peak load (${elasticity.peakRps} req/s) for ${input.users.toLocaleString("en-IN")} users fits cleanly within a single campus server envelope (≤ ${th.privateCloudMaxPeakRps} req/s at ${elasticity.targetUtilisationPct}% target utilisation).`
    );
  } else if (rD2) {
    deploymentModel = "Hybrid";
    rationale.push(
      `Campus residency is required, yet traffic reaches ${elasticity.peakRps} req/s across ${input.users.toLocaleString("en-IN")} users — keep sensitive records on campus private servers while bursting stateless web traffic to public cloud.`
    );
  } else if (rD3) {
    deploymentModel = "Community";
    rationale.push(
      "Workload is jointly governed across multiple partner colleges/departments, making a shared Community Cloud cheaper to govern than isolated Private Clouds."
    );
  } else {
    deploymentModel = "Public";
    rationale.push(
      `No campus data-residency constraint is active; Public Cloud eliminates ₹${CLOUDWISE_CONFIG.rateCard.onPremise.oneTimeCapexInr.toLocaleString("en-IN")} upfront server CapEx and delivers instant horizontal elasticity.`
    );
  }

  // Service model rules
  const iaasOnDemand = byId["iaas-ondemand"].totalMonthlyInr;
  const iaasReserved = byId["iaas-reserved"].totalMonthlyInr;
  const iaasMixed = byId["iaas-mixed"].totalMonthlyInr;
  const paasTotal = byId["paas"].totalMonthlyInr;
  const saasTotal = byId["saas"].totalMonthlyInr;
  const onPremTotal = byId["on-premise"].totalMonthlyInr;

  const isSteady = elasticity.burstRatio < th.reservedSteadyBurstRatioMax;
  const rS1 = input.requiresOsControl && isSteady && iaasReserved < iaasOnDemand;
  const rS2 = input.requiresOsControl && !rS1;
  const rS3 =
    !input.requiresOsControl &&
    elasticity.burstRatio < th.saasMaxBurstRatio &&
    saasTotal <= Math.min(paasTotal, iaasOnDemand, iaasMixed) * th.saasCompetitiveMultiplier;
  const rS4 = !input.requiresOsControl && !rS3;

  const rE1 = iaasMixed < iaasOnDemand && iaasMixed < iaasReserved;
  const rE2 = onPremTotal < Math.min(iaasOnDemand, iaasReserved, iaasMixed, paasTotal, saasTotal);

  rulesTriggered.push(
    {
      id: "R-S1",
      category: "service",
      title: "Steady Workload + OS Control",
      condition: `OS-level control required AND burst ratio < ${th.reservedSteadyBurstRatioMax}× AND Reserved cheaper than On-Demand`,
      outcome: "IaaS (Reserved)",
      matched: rS1,
    },
    {
      id: "R-S2",
      category: "service",
      title: "Variable Workload + OS Control",
      condition: "OS-level control required AND bursty/elastic traffic profile",
      outcome: "IaaS (Mixed / On-Demand)",
      matched: rS2,
    },
    {
      id: "R-S3",
      category: "service",
      title: "Predictable SaaS Cost Advantage",
      condition: `No OS control AND burst ratio < ${th.saasMaxBurstRatio}× AND SaaS ≤ ${Math.round(th.saasCompetitiveMultiplier * 100)}% of best PaaS/IaaS`,
      outcome: "SaaS",
      matched: rS3,
    },
    {
      id: "R-S4",
      category: "service",
      title: "Managed Elastic App Default",
      condition: "No OS control needed; custom or spiky app benefits from 1-instance auto-scaling",
      outcome: "PaaS",
      matched: rS4,
    },
    {
      id: "R-E1",
      category: "economics",
      title: "Mixed Base+Burst Beats Pure Plans",
      condition: "Reserved base + On-Demand peak < pure On-Demand AND < pure Reserved",
      outcome: "Enable Mixed IaaS Plan",
      matched: rE1,
    },
    {
      id: "R-E2",
      category: "economics",
      title: "36-Month Amortized On-Premise Advantage",
      condition: "Amortized on-premise monthly cost is lower than every cloud model",
      outcome: "Evaluate Hardware Purchase",
      matched: rE2,
    }
  );

  let serviceModel: ServiceModel = "PaaS";
  let serviceSubtype = "Managed PaaS";
  let recommendedId: ModelCostBreakdown["id"] = "paas";

  if (rS1) {
    serviceModel = "IaaS";
    serviceSubtype = `Reserved ${selectedTierLabel}`;
    recommendedId = "iaas-reserved";
    rationale.push(
      `OS-level control is required and traffic is steady (burst ratio ${elasticity.burstRatio}× < ${th.reservedSteadyBurstRatioMax}×), so the 40% Reserved discount cuts compute below On-Demand.`
    );
  } else if (rS2) {
    serviceModel = "IaaS";
    if (rE1) {
      serviceSubtype = `Mixed ${selectedTierLabel} (Reserved Base + On-Demand Burst)`;
      recommendedId = "iaas-mixed";
      rationale.push(
        `OS-level control is required with spiky traffic (burst ratio ${elasticity.burstRatio}×). A Mixed plan pairs 40%-discounted reserved base instances with on-demand bursts.`
      );
    } else {
      serviceSubtype = `On-Demand ${selectedTierLabel}`;
      recommendedId = "iaas-ondemand";
      rationale.push(
        `OS-level control is required with highly elastic demand (burst ratio ${elasticity.burstRatio}×), avoiding wasted 720-hour reserved commitments.`
      );
    }
  } else if (rS3) {
    serviceModel = "SaaS";
    serviceSubtype = "Per-User SaaS Subscription";
    recommendedId = "saas";
    rationale.push(
      `No OS control is needed and SaaS (₹${saasTotal.toLocaleString("en-IN")}/mo for ${input.users.toLocaleString("en-IN")} users) stays within ${Math.round(th.saasCompetitiveMultiplier * 100)}% of custom hosting while delivering unlimited capacity and zero DevOps maintenance.`
    );
  } else {
    serviceModel = "PaaS";
    serviceSubtype = "Auto-Scaling PaaS";
    recommendedId = "paas";
    rationale.push(
      `No OS-level access is needed; PaaS removes OS patching and scales cleanly one 150 req/s instance at a time (saving ${elasticity.overProvisioningWastePct}% vs peak-fixed sizing).`
    );
  }

  if (rE2) {
    rationale.push(
      `Over a 36-month amortization window, On-Premise hardware (₹${onPremTotal.toLocaleString("en-IN")}/mo incl. power & upkeep) undercuts cloud options — review the Break-Even chart for cash-flow vs CapEx timing.`
    );
  }

  const sortedByCost = [...costs].sort((a, b) => a.totalMonthlyInr - b.totalMonthlyInr);
  const cheapest = sortedByCost[0];
  const recommendedCost = byId[recommendedId];

  const tradeoffNote =
    cheapest.id !== recommendedId
      ? `${cheapest.label} is strictly cheaper by ₹${round2(recommendedCost.totalMonthlyInr - cheapest.totalMonthlyInr).toLocaleString("en-IN")}/mo, but ${serviceSubtype} better matches your control, residency, or operational-effort requirements.`
      : null;

  return {
    serviceModel,
    serviceSubtype,
    deploymentModel,
    headline: `${serviceModel} on ${deploymentModel} Cloud`,
    rationale,
    cheapestModelId: cheapest.id,
    cheapestModelLabel: cheapest.label,
    cheapestMonthlyInr: cheapest.totalMonthlyInr,
    selectedIaasTier: selectedTierId,
    selectedIaasTierLabel: selectedTierLabel,
    tradeoffNote,
    rulesTriggered,
  };
}

/**
 * Full end-to-end CloudWise cost, recommendation, elasticity, mixed-plan, and break-even estimator.
 */
export function runCloudWiseEstimate(rawInput: WorkloadInput): EstimateResponse {
  const input: WorkloadInput = {
    ...rawInput,
    sharedConsortium: Boolean(rawInput.sharedConsortium),
    preferredIaasTier: rawInput.preferredIaasTier ?? "auto",
  };

  const { rateCard, hoursInMonth, daysInMonth } = CLOUDWISE_CONFIG;
  const storageInr = round2(input.storageGb * rateCard.storagePerGbMonthInr);
  const transferInr = round2(input.dataOutGb * rateCard.dataTransferOutPerGbInr);

  const selectedTier = selectIaasTier(input.hourlyRps, input.preferredIaasTier);
  const elasticity = simulateElasticity(
    input.hourlyRps,
    selectedTier.label,
    selectedTier.capacityRps,
    selectedTier.hourlyRateInr
  );

  const paasElasticity = simulateElasticity(
    input.hourlyRps,
    rateCard.paas.label,
    rateCard.paas.capacityRps,
    rateCard.paas.hourlyRateInr
  );

  const reservedComputeInr = round2(
    elasticity.peakInstances *
      selectedTier.hourlyRateInr *
      (1 - rateCard.reservedDiscountRate) *
      hoursInMonth
  );

  const mixedPlan = optimizeMixedPlan(
    input.hourlyRps,
    storageInr,
    transferInr,
    input.preferredIaasTier
  );

  const saasComputeInr = round2(input.users * rateCard.saas.monthlyRatePerUserInr);

  // On-premise server (= VM Large: 400 req/s, 70% effective = 280 req/s)
  const onPremiseServers = computeInstancesNeeded(
    elasticity.peakRps,
    rateCard.onPremise.capacityRps
  );
  const onPremiseAmortizedCapex = round2(
    (onPremiseServers * rateCard.onPremise.oneTimeCapexInr) /
      rateCard.onPremise.amortizationMonths
  );
  const onPremiseUpkeep = round2(
    onPremiseServers * rateCard.onPremise.monthlyPowerAndUpkeepInr
  );

  const costs: ModelCostBreakdown[] = [
    {
      id: "iaas-ondemand",
      label: "IaaS On-Demand",
      category: "IaaS",
      tierNote: `${selectedTier.shortName} · ₹${selectedTier.hourlyRateInr}/hr · ${selectedTier.capacityRps} req/s`,
      computeInr: elasticity.elasticMonthlyComputeInr,
      storageInr,
      transferInr,
      upkeepInr: 0,
      totalMonthlyInr: round2(elasticity.elasticMonthlyComputeInr + storageInr + transferInr),
      unitCountLabel: `${elasticity.totalDailyElasticInstanceHours} inst-hr/day (peak ${elasticity.peakInstances})`,
      notes: "Billed hourly per active instance across 30 days.",
    },
    {
      id: "iaas-reserved",
      label: "IaaS Reserved",
      category: "IaaS",
      tierNote: `${selectedTier.shortName} · 40% off · 720 hrs/mo`,
      computeInr: reservedComputeInr,
      storageInr,
      transferInr,
      upkeepInr: 0,
      totalMonthlyInr: round2(reservedComputeInr + storageInr + transferInr),
      unitCountLabel: `${elasticity.peakInstances} reserved VM${elasticity.peakInstances > 1 ? "s" : ""} × 720 hr`,
      notes: "40% discount charged for every hour of the month for peak coverage.",
    },
    {
      id: "iaas-mixed",
      label: "IaaS Mixed (Optimal)",
      category: "IaaS",
      tierNote: `${mixedPlan.tierLabel} · ${mixedPlan.reservedCount} res. + burst`,
      computeInr: round2(mixedPlan.reservedComputeInr + mixedPlan.onDemandBurstComputeInr),
      storageInr,
      transferInr,
      upkeepInr: 0,
      totalMonthlyInr: mixedPlan.totalMonthlyInr,
      unitCountLabel: `${mixedPlan.reservedCount} reserved + up to ${Math.max(0, mixedPlan.peakInstances - mixedPlan.reservedCount)} burst`,
      notes: "Auto-optimized base reserved load plus on-demand burst capacity.",
    },
    {
      id: "paas",
      label: "PaaS App Platform",
      category: "PaaS",
      tierNote: `Managed · ₹${rateCard.paas.hourlyRateInr}/hr · ${rateCard.paas.capacityRps} req/s`,
      computeInr: paasElasticity.elasticMonthlyComputeInr,
      storageInr,
      transferInr,
      upkeepInr: 0,
      totalMonthlyInr: round2(paasElasticity.elasticMonthlyComputeInr + storageInr + transferInr),
      unitCountLabel: `${paasElasticity.totalDailyElasticInstanceHours} inst-hr/day (peak ${paasElasticity.peakInstances})`,
      notes: "Managed runtime scaling 1 instance at a time; zero OS patching.",
    },
    {
      id: "saas",
      label: "SaaS Subscription",
      category: "SaaS",
      tierNote: `₹${rateCard.saas.monthlyRatePerUserInr}/user/mo · Unlimited req/s`,
      computeInr: saasComputeInr,
      storageInr,
      transferInr,
      upkeepInr: 0,
      totalMonthlyInr: round2(saasComputeInr + storageInr + transferInr),
      unitCountLabel: `${input.users.toLocaleString("en-IN")} seats (unlimited req/s)`,
      notes: "Seat-based subscription plus ABES Cloud storage & egress rates.",
    },
    {
      id: "on-premise",
      label: "On-Premise Server",
      category: "On-Premise",
      tierNote: `${onPremiseServers}× server (= VM Large) · 36-mo amort.`,
      computeInr: onPremiseAmortizedCapex,
      storageInr: 0,
      transferInr: 0,
      upkeepInr: onPremiseUpkeep,
      totalMonthlyInr: round2(onPremiseAmortizedCapex + onPremiseUpkeep),
      unitCountLabel: `${onPremiseServers} physical server${onPremiseServers > 1 ? "s" : ""}`,
      notes: `₹${(onPremiseServers * rateCard.onPremise.oneTimeCapexInr).toLocaleString("en-IN")} CapEx ÷ 36 mo + ₹${onPremiseUpkeep.toLocaleString("en-IN")}/mo power & upkeep.`,
      isOnPremise: true,
    },
  ];

  const recommendation = buildRecommendation(
    input,
    selectedTier.label,
    selectedTier.id,
    elasticity,
    costs
  );

  const breakEven = buildBreakEvenAnalysis(onPremiseServers, {
    iaasOnDemand: costs[0].totalMonthlyInr,
    iaasReserved: costs[1].totalMonthlyInr,
    iaasMixed: costs[2].totalMonthlyInr,
    paas: costs[3].totalMonthlyInr,
    saas: costs[4].totalMonthlyInr,
  });

  return {
    input,
    parameters: {
      targetUtilisation: CLOUDWISE_CONFIG.targetUtilisation,
      minimumInstances: CLOUDWISE_CONFIG.minimumInstances,
      scaleUpDelayHours: CLOUDWISE_CONFIG.scaleUpDelayHours,
      hoursInMonth,
      daysInMonth,
    },
    recommendation,
    costs,
    elasticity,
    paasElasticity,
    mixedPlan,
    breakEven,
  };
}

export function formatInr(amount: number, compact = false): string {
  if (compact) {
    if (amount >= 10_00_000) return `₹${(amount / 1_00_000).toFixed(1)}L`;
    if (amount >= 1_00_000) return `₹${(amount / 1_00_000).toFixed(2)}L`;
    if (amount >= 10_000) return `₹${(amount / 1_000).toFixed(1)}k`;
  }
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

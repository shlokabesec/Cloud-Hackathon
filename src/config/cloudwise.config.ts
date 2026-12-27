/**
 * CloudWise — Single Source of Truth for System Parameters & ABES Cloud Rate Card
 * Fundamental Cloud Computing (25VA302) · Problem 2 · Cloud Hackathon 2026
 *
 * Edit values in this single file to adjust capacity targets, scaling delay,
 * pricing, or amortization — ideal for live viva parameter changes.
 */

export type IaasTierKey = "iaas-small" | "iaas-medium" | "iaas-large";

export interface IaasTierSpec {
  id: IaasTierKey;
  shortName: string;
  label: string;
  spec: string;
  vcpu: number;
  ramGb: number;
  hourlyRateInr: number;
  capacityRps: number;
}

export const CLOUDWISE_CONFIG = {
  problemNumber: 2 as const,
  appName: "CloudWise",
  subtitle: "ABES Cloud Service-Model & Economics Advisor",
  currency: "INR" as const,
  currencySymbol: "₹",

  // Core Elasticity & Utilisation Parameters (Problem 2, Page 1)
  targetUtilisation: 0.7, // 70% per instance
  minimumInstances: 1, // never below 1 at any hour
  scaleUpDelayHours: 1, // a new instance serves traffic only from the next hour

  // Billing Time Horizon
  daysInMonth: 30,
  hoursPerDay: 24,
  hoursInMonth: 720, // 30 × 24
  breakEvenHorizonMonths: 60, // 5-year TCO projection window

  // Fictional ABES Cloud Rate Card (INR)
  rateCard: {
    iaasTiers: {
      "iaas-small": {
        id: "iaas-small",
        shortName: "VM Small",
        label: "IaaS VM Small",
        spec: "2 vCPU, 4 GB RAM",
        vcpu: 2,
        ramGb: 4,
        hourlyRateInr: 4,
        capacityRps: 100,
      },
      "iaas-medium": {
        id: "iaas-medium",
        shortName: "VM Medium",
        label: "IaaS VM Medium",
        spec: "4 vCPU, 8 GB RAM",
        vcpu: 4,
        ramGb: 8,
        hourlyRateInr: 8,
        capacityRps: 200,
      },
      "iaas-large": {
        id: "iaas-large",
        shortName: "VM Large",
        label: "IaaS VM Large",
        spec: "8 vCPU, 16 GB RAM",
        vcpu: 8,
        ramGb: 16,
        hourlyRateInr: 16,
        capacityRps: 400,
      },
    } satisfies Record<IaasTierKey, IaasTierSpec>,

    // Reserved IaaS: 40% off, charged for all 720 hours of the month
    reservedDiscountRate: 0.4,

    // PaaS app instance: ₹6/hr, scales one instance at a time, 150 req/s
    paas: {
      id: "paas",
      label: "PaaS App Instance",
      spec: "Managed runtime · scales 1 instance at a time",
      hourlyRateInr: 6,
      capacityRps: 150,
    },

    // SaaS subscription: ₹150 per user per month, unlimited traffic capacity
    saas: {
      id: "saas",
      label: "SaaS Subscription",
      spec: "Per-user monthly seat · unlimited capacity",
      monthlyRatePerUserInr: 150,
    },

    // On-premise server (= VM Large): ₹2,40,000 one-time over 36 months + ₹3,000/mo power & upkeep
    onPremise: {
      id: "on-premise",
      label: "On-Premise Server",
      spec: "Equivalent to VM Large (8 vCPU, 16 GB)",
      oneTimeCapexInr: 240000,
      amortizationMonths: 36,
      monthlyPowerAndUpkeepInr: 3000,
      capacityRps: 400,
    },

    // Cloud storage & network egress
    storagePerGbMonthInr: 2,
    dataTransferOutPerGbInr: 5,
  },

  // Recommendation Rule Thresholds (mirrored verbatim on /how-we-decide)
  recommendationThresholds: {
    privateCloudMaxUsers: 500,
    privateCloudMaxPeakRps: 280, // fits cleanly on 1 campus server at 70% of 400 req/s
    hybridBurstRatioTrigger: 2.5,
    reservedSteadyBurstRatioMax: 1.8,
    saasCompetitiveMultiplier: 1.15,
    saasMaxBurstRatio: 2.4,
  },
} as const;

export const IAAS_TIER_LIST: IaasTierSpec[] = [
  CLOUDWISE_CONFIG.rateCard.iaasTiers["iaas-small"],
  CLOUDWISE_CONFIG.rateCard.iaasTiers["iaas-medium"],
  CLOUDWISE_CONFIG.rateCard.iaasTiers["iaas-large"],
];

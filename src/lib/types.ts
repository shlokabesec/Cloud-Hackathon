import type { IaasTierKey } from "../config/cloudwise.config";

export type ServiceModel = "IaaS" | "PaaS" | "SaaS";
export type DeploymentModel = "Public" | "Private" | "Hybrid" | "Community";

export interface WorkloadInput {
  name?: string;
  description?: string;
  users: number;
  hourlyRps: number[]; // length 24 (hours 00..23)
  storageGb: number;
  dataOutGb: number;
  requiresOsControl: boolean;
  mustStayOnCampus: boolean;
  sharedConsortium?: boolean; // Optional toggle enabling Community Cloud rule
  preferredIaasTier?: IaasTierKey | "auto";
}

export interface ModelCostBreakdown {
  id:
    | "iaas-ondemand"
    | "iaas-reserved"
    | "iaas-mixed"
    | "paas"
    | "saas"
    | "on-premise";
  label: string;
  category: ServiceModel | "On-Premise";
  tierNote: string;
  computeInr: number;
  storageInr: number;
  transferInr: number;
  upkeepInr: number; // only non-zero for on-premise (power & upkeep)
  totalMonthlyInr: number;
  unitCountLabel: string;
  notes: string;
  isOnPremise?: boolean;
}

export interface HourlySimulationPoint {
  hour: number;
  label: string; // "00:00" .. "23:00"
  rps: number;
  neededInstances: number;
  runningInstances: number; // reflects scaleUpDelayHours
  fixedPeakInstances: number;
  effectiveCapacityRps: number; // running * cap * targetUtil
  rawCapacityRps: number; // running * cap
  utilisationPct: number; // rps / (running * cap) * 100
  isSlaBreach: boolean;
  breachDeficitRps: number;
  hourlyComputeInr: number;
  fixedHourlyComputeInr: number;
}

export interface ElasticitySimulationResult {
  instanceLabel: string;
  instanceCapacityRps: number;
  effectiveCapacityPerInstanceRps: number;
  hourlyRateInr: number;
  targetUtilisationPct: number;
  scaleUpDelayHours: number;
  minimumInstances: number;
  peakRps: number;
  avgRps: number;
  minRps: number;
  burstRatio: number; // peak / avg
  peakInstances: number;
  totalDailyElasticInstanceHours: number;
  totalDailyFixedInstanceHours: number;
  overProvisioningWastePct: number;
  elasticMonthlyComputeInr: number;
  fixedPeakMonthlyComputeInr: number;
  monthlySavingsByScalingInr: number;
  slaBreachCount: number;
  slaBreachHours: number[];
  hourly: HourlySimulationPoint[];
}

export interface MixedPlanPoint {
  reservedCount: number;
  reservedComputeInr: number;
  onDemandBurstComputeInr: number;
  totalMonthlyInr: number;
}

export interface MixedPlanOptimization {
  tierId: IaasTierKey;
  tierLabel: string;
  hourlyRateInr: number;
  reservedCount: number;
  peakInstances: number;
  reservedComputeInr: number;
  onDemandBurstComputeInr: number;
  storageInr: number;
  transferInr: number;
  totalMonthlyInr: number;
  savingsVsOnDemandInr: number;
  savingsVsReservedInr: number;
  curve: MixedPlanPoint[];
  allTiersSummary: Array<{
    tierId: IaasTierKey;
    tierLabel: string;
    optimalReserved: number;
    totalMonthlyInr: number;
  }>;
}

export interface BreakEvenPoint {
  month: number;
  onPremise: number;
  iaasOnDemand: number;
  iaasReserved: number;
  iaasMixed: number;
  paas: number;
  saas: number;
}

export interface BreakEvenSummary {
  onPremiseServers: number;
  oneTimeCapexInr: number;
  monthlyUpkeepInr: number;
  crossoverMonths: {
    vsOnDemand: number | null;
    vsReserved: number | null;
    vsMixed: number | null;
    vsPaas: number | null;
    vsSaas: number | null;
  };
  series: BreakEvenPoint[];
}

export interface TriggeredRule {
  id: string;
  category: "service" | "deployment" | "economics";
  title: string;
  condition: string;
  outcome: string;
  matched: boolean;
}

export interface RecommendationResult {
  serviceModel: ServiceModel;
  serviceSubtype: string;
  deploymentModel: DeploymentModel;
  headline: string;
  rationale: string[];
  cheapestModelId: ModelCostBreakdown["id"];
  cheapestModelLabel: string;
  cheapestMonthlyInr: number;
  selectedIaasTier: IaasTierKey;
  selectedIaasTierLabel: string;
  tradeoffNote: string | null;
  rulesTriggered: TriggeredRule[];
}

export interface EstimateResponse {
  input: WorkloadInput;
  parameters: {
    targetUtilisation: number;
    minimumInstances: number;
    scaleUpDelayHours: number;
    hoursInMonth: number;
    daysInMonth: number;
  };
  recommendation: RecommendationResult;
  costs: ModelCostBreakdown[];
  elasticity: ElasticitySimulationResult; // for recommended/selected IaaS tier
  paasElasticity: ElasticitySimulationResult; // for PaaS 150 req/s comparison
  mixedPlan: MixedPlanOptimization;
  breakEven: BreakEvenSummary;
}

export interface SavedScenarioRecord {
  id: string;
  slug: string;
  name: string;
  description: string;
  workload: WorkloadInput;
  estimate: EstimateResponse;
  isSeeded: boolean;
  createdBy: string;
  createdAt: string;
}

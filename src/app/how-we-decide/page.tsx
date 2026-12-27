import { CLOUDWISE_CONFIG, IAAS_TIER_LIST } from "@/config/cloudwise.config";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function HowWeDecidePage() {
  const { rateCard, recommendationThresholds: th } = CLOUDWISE_CONFIG;

  const deploymentRules = [
    {
      id: "R-D1",
      priority: "1",
      condition: `mustStayOnCampus === true AND users ≤ ${th.privateCloudMaxUsers} AND peakRps ≤ ${th.privateCloudMaxPeakRps}`,
      outcome: "Private Cloud",
      badgeClass: "bg-[#F1ECF4] text-[#5D4A68] border-[#D8CCE0]",
      reason: "Sensitive campus data fits comfortably on one on-premise server (= VM Large at 70% of 400 req/s).",
    },
    {
      id: "R-D2",
      priority: "2",
      condition: `mustStayOnCampus === true AND (users > ${th.privateCloudMaxUsers} OR peakRps > ${th.privateCloudMaxPeakRps})`,
      outcome: "Hybrid Cloud",
      badgeClass: "bg-[#E6EFF7] text-[#1C4E78] border-[#BDD3E6]",
      reason: "Primary records stay on campus private hardware while elastic web peaks overflow to public cloud.",
    },
    {
      id: "R-D3",
      priority: "3",
      condition: "mustStayOnCampus === false AND sharedConsortium === true",
      outcome: "Community Cloud",
      badgeClass: "bg-[#E5F2EE] text-[#196752] border-[#BFD9D0]",
      reason: "Multiple partner institutions share governance, security standards, and fixed infrastructure costs.",
    },
    {
      id: "R-D4",
      priority: "4 (Default)",
      condition: "No campus residency restriction AND single organization",
      outcome: "Public Cloud",
      badgeClass: "bg-[#FCECE6] text-[#A83E21] border-[#E8C5B8]",
      reason: "Zero upfront server CapEx, rapid elasticity, and pay-as-you-go billing on metered usage.",
    },
  ];

  const serviceRules = [
    {
      id: "R-S1",
      priority: "1",
      condition: `requiresOsControl === true AND burstRatio < ${th.reservedSteadyBurstRatioMax}× AND Reserved < On-Demand`,
      outcome: "IaaS (Reserved)",
      badgeClass: "bg-[#E6EFF7] text-[#1C4E78] border-[#BDD3E6]",
      reason: "Root/kernel control is mandatory and flat 24×7 traffic extracts maximum value from the 40% reserved discount.",
    },
    {
      id: "R-S2",
      priority: "2",
      condition: "requiresOsControl === true (variable/spiky traffic)",
      outcome: "IaaS (Mixed / On-Demand)",
      badgeClass: "bg-[#FCECE6] text-[#A83E21] border-[#E8C5B8]",
      reason: "OS control required; variable spikes make a Mixed base+burst plan or pure On-Demand cheaper than reserving peak.",
    },
    {
      id: "R-S3",
      priority: "3",
      condition: `requiresOsControl === false AND burstRatio < ${th.saasMaxBurstRatio}× AND SaaS ≤ ${Math.round(th.saasCompetitiveMultiplier * 100)}% of best PaaS/IaaS`,
      outcome: "SaaS",
      badgeClass: "bg-[#FBF3DF] text-[#8E610C] border-[#E6CFA0]",
      reason: "Predictable per-user pricing with unlimited capacity and zero patching or server operations overhead.",
    },
    {
      id: "R-S4",
      priority: "4 (Default)",
      condition: "requiresOsControl === false (custom or spiky web app)",
      outcome: "PaaS",
      badgeClass: "bg-[#E5F2EE] text-[#196752] border-[#BFD9D0]",
      reason: "Managed application runtime scaling one 150 req/s instance at a time with rapid developer deploys.",
    },
  ];

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <section className="rounded-2xl border border-[#12262E] bg-[#12262E] text-[#F6F2EA] overflow-hidden">
        <div className="h-1.5 bg-[#C44D2C]" />
        <div className="p-6 sm:p-9">
          <p className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-[#F3C969]">
            Transparent Decision Engine · Units 1–3
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#FFFDF9]">
            How CloudWise Decides
          </h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#CBD8DC]">
            Every recommendation, sizing formula, and rupee value is deterministic and auditable. All system parameters live in one single file:{" "}
            <code className="rounded bg-[#1E3B46] px-2 py-0.5 font-mono-num text-[13px] text-[#F3C969]">
              src/config/cloudwise.config.ts
            </code>
          </p>
        </div>
      </section>

      {/* Core Parameters */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#DDD4C4] bg-[#FFFDF9] p-5">
          <div className="font-mono-num text-[11px] uppercase tracking-[0.08em] text-[#5C6B70]">
            Target Utilisation
          </div>
          <div className="mt-1 font-display text-3xl font-semibold text-[#196752]">
            {Math.round(CLOUDWISE_CONFIG.targetUtilisation * 100)}%
          </div>
          <p className="mt-1 text-[13px] text-[#4E5D63]">
            Headroom target per instance before scaling out.
          </p>
        </div>
        <div className="rounded-xl border border-[#DDD4C4] bg-[#FFFDF9] p-5">
          <div className="font-mono-num text-[11px] uppercase tracking-[0.08em] text-[#5C6B70]">
            Minimum Instances
          </div>
          <div className="mt-1 font-display text-3xl font-semibold text-[#1C4E78]">
            {CLOUDWISE_CONFIG.minimumInstances}
          </div>
          <p className="mt-1 text-[13px] text-[#4E5D63]">
            Baseline availability maintained at every hour (00:00–23:00).
          </p>
        </div>
        <div className="rounded-xl border border-[#DDD4C4] bg-[#FFFDF9] p-5">
          <div className="font-mono-num text-[11px] uppercase tracking-[0.08em] text-[#5C6B70]">
            Scale-Up Delay
          </div>
          <div className="mt-1 font-display text-3xl font-semibold text-[#C44D2C]">
            {CLOUDWISE_CONFIG.scaleUpDelayHours} hour
          </div>
          <p className="mt-1 text-[13px] text-[#4E5D63]">
            New instances serve traffic only starting from the next hour.
          </p>
        </div>
      </section>

      {/* Core Formulas */}
      <section className="rounded-2xl border border-[#DDD4C4] bg-[#EDE6D8] p-6 space-y-3">
        <h2 className="font-display text-2xl font-semibold text-[#12262E]">
          Exact Formulas Implemented
        </h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 font-mono-num text-[12.5px]">
          <div className="rounded-lg border border-[#D4CBB8] bg-[#FFFDF9] p-4">
            <div className="text-[10.5px] uppercase text-[#C44D2C] font-semibold">Scaling Capacity</div>
            <div className="mt-1 text-[#12262E]">
              needed[h] = max(1, ceil(rps[h] ÷ (capacity × 0.70)))
            </div>
          </div>
          <div className="rounded-lg border border-[#D4CBB8] bg-[#FFFDF9] p-4">
            <div className="text-[10.5px] uppercase text-[#A82438] font-semibold">1-Hour Scale-Up Delay</div>
            <div className="mt-1 text-[#12262E]">
              running[h] = min(needed[h], h &lt; 1 ? needed[0] : needed[h - 1])
            </div>
          </div>
          <div className="rounded-lg border border-[#D4CBB8] bg-[#FFFDF9] p-4">
            <div className="text-[10.5px] uppercase text-[#196752] font-semibold">Over-Provisioning Waste</div>
            <div className="mt-1 text-[#12262E]">
              waste% = (peak×24 − Σneeded) ÷ (peak×24) × 100
            </div>
          </div>
          <div className="rounded-lg border border-[#D4CBB8] bg-[#FFFDF9] p-4">
            <div className="text-[10.5px] uppercase text-[#5D4A68] font-semibold">Mixed Optimizer (Bonus)</div>
            <div className="mt-1 text-[#12262E]">
              min over r∈[0..peak]: r×rate×0.6×720 + 30×Σmax(0, n[h]−r)×rate
            </div>
          </div>
        </div>
      </section>

      {/* Deployment Model Rules */}
      <section className="rounded-2xl border border-[#DDD4C4] bg-[#FFFDF9] p-6 overflow-x-auto">
        <h2 className="font-display text-2xl font-semibold text-[#12262E]">
          Deployment Model Rules
        </h2>
        <table className="mt-4 w-full min-w-[680px] border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-y border-[#DDD4C4] bg-[#F6F2EA] font-mono-num text-[11px] uppercase tracking-[0.06em] text-[#4E5D63]">
              <th className="py-2.5 px-3">Rule</th>
              <th className="py-2.5 px-3">Priority</th>
              <th className="py-2.5 px-3">Condition</th>
              <th className="py-2.5 px-3">Outcome</th>
              <th className="py-2.5 px-3">Rationale</th>
            </tr>
          </thead>
          <tbody>
            {deploymentRules.map((r) => (
              <tr key={r.id} className="border-b border-[#ECE4D6]">
                <td className="py-3 px-3 font-mono-num font-semibold text-[#12262E]">{r.id}</td>
                <td className="py-3 px-3 font-mono-num text-[#4E5D63]">{r.priority}</td>
                <td className="py-3 px-3 font-mono-num text-[12px] text-[#2B3B41]">{r.condition}</td>
                <td className="py-3 px-3">
                  <span className={`inline-block rounded border px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap ${r.badgeClass}`}>
                    {r.outcome}
                  </span>
                </td>
                <td className="py-3 px-3 text-[#4E5D63]">{r.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Service Model Rules */}
      <section className="rounded-2xl border border-[#DDD4C4] bg-[#FFFDF9] p-6 overflow-x-auto">
        <h2 className="font-display text-2xl font-semibold text-[#12262E]">
          Service Model Rules
        </h2>
        <table className="mt-4 w-full min-w-[680px] border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-y border-[#DDD4C4] bg-[#F6F2EA] font-mono-num text-[11px] uppercase tracking-[0.06em] text-[#4E5D63]">
              <th className="py-2.5 px-3">Rule</th>
              <th className="py-2.5 px-3">Priority</th>
              <th className="py-2.5 px-3">Condition</th>
              <th className="py-2.5 px-3">Outcome</th>
              <th className="py-2.5 px-3">Rationale</th>
            </tr>
          </thead>
          <tbody>
            {serviceRules.map((r) => (
              <tr key={r.id} className="border-b border-[#ECE4D6]">
                <td className="py-3 px-3 font-mono-num font-semibold text-[#12262E]">{r.id}</td>
                <td className="py-3 px-3 font-mono-num text-[#4E5D63]">{r.priority}</td>
                <td className="py-3 px-3 font-mono-num text-[12px] text-[#2B3B41]">{r.condition}</td>
                <td className="py-3 px-3">
                  <span className={`inline-block rounded border px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap ${r.badgeClass}`}>
                    {r.outcome}
                  </span>
                </td>
                <td className="py-3 px-3 text-[#4E5D63]">{r.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* ABES Cloud Rate Card */}
      <section className="rounded-2xl border border-[#DDD4C4] bg-[#FFFDF9] p-6 overflow-x-auto">
        <h2 className="font-display text-2xl font-semibold text-[#12262E]">
          Fictional ABES Cloud Rate Card
        </h2>
        <table className="mt-4 w-full min-w-[580px] border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-y border-[#DDD4C4] bg-[#F6F2EA] font-mono-num text-[11px] uppercase tracking-[0.06em] text-[#4E5D63]">
              <th className="py-2.5 px-3">Offering</th>
              <th className="py-2.5 px-3">Specification</th>
              <th className="py-2.5 px-3 text-right">Price (INR)</th>
              <th className="py-2.5 px-3 text-right">Capacity</th>
            </tr>
          </thead>
          <tbody>
            {IAAS_TIER_LIST.map((t) => (
              <tr key={t.id} className="border-b border-[#ECE4D6]">
                <td className="py-2.5 px-3 font-semibold text-[#12262E]">{t.label}</td>
                <td className="py-2.5 px-3 text-[#4E5D63]">{t.spec}</td>
                <td className="py-2.5 px-3 text-right font-mono-num">₹{t.hourlyRateInr}/hr</td>
                <td className="py-2.5 px-3 text-right font-mono-num">{t.capacityRps} req/s</td>
              </tr>
            ))}
            <tr className="border-b border-[#ECE4D6]">
              <td className="py-2.5 px-3 font-semibold text-[#12262E]">Reserved IaaS (any size)</td>
              <td className="py-2.5 px-3 text-[#4E5D63]">Billed for all 720 hours/month</td>
              <td className="py-2.5 px-3 text-right font-mono-num">40% off</td>
              <td className="py-2.5 px-3 text-right font-mono-num">Same as on-demand</td>
            </tr>
            <tr className="border-b border-[#ECE4D6]">
              <td className="py-2.5 px-3 font-semibold text-[#12262E]">{rateCard.paas.label}</td>
              <td className="py-2.5 px-3 text-[#4E5D63]">{rateCard.paas.spec}</td>
              <td className="py-2.5 px-3 text-right font-mono-num">₹{rateCard.paas.hourlyRateInr}/hr</td>
              <td className="py-2.5 px-3 text-right font-mono-num">{rateCard.paas.capacityRps} req/s</td>
            </tr>
            <tr className="border-b border-[#ECE4D6]">
              <td className="py-2.5 px-3 font-semibold text-[#12262E]">{rateCard.saas.label}</td>
              <td className="py-2.5 px-3 text-[#4E5D63]">{rateCard.saas.spec}</td>
              <td className="py-2.5 px-3 text-right font-mono-num">₹{rateCard.saas.monthlyRatePerUserInr}/user/mo</td>
              <td className="py-2.5 px-3 text-right font-mono-num">Unlimited</td>
            </tr>
            <tr className="border-b border-[#ECE4D6]">
              <td className="py-2.5 px-3 font-semibold text-[#12262E]">{rateCard.onPremise.label}</td>
              <td className="py-2.5 px-3 text-[#4E5D63]">{rateCard.onPremise.spec}</td>
              <td className="py-2.5 px-3 text-right font-mono-num">₹2,40,000 / 36 mo + ₹3,000/mo</td>
              <td className="py-2.5 px-3 text-right font-mono-num">{rateCard.onPremise.capacityRps} req/s</td>
            </tr>
            <tr className="border-b border-[#ECE4D6]">
              <td className="py-2.5 px-3 font-semibold text-[#12262E]">Block / Object Storage</td>
              <td className="py-2.5 px-3 text-[#4E5D63]">Per GB provisioned monthly</td>
              <td className="py-2.5 px-3 text-right font-mono-num">₹{rateCard.storagePerGbMonthInr}/GB-mo</td>
              <td className="py-2.5 px-3 text-right font-mono-num">—</td>
            </tr>
            <tr>
              <td className="py-2.5 px-3 font-semibold text-[#12262E]">Data Transfer Out (Egress)</td>
              <td className="py-2.5 px-3 text-[#4E5D63]">Outbound internet traffic</td>
              <td className="py-2.5 px-3 text-right font-mono-num">₹{rateCard.dataTransferOutPerGbInr}/GB</td>
              <td className="py-2.5 px-3 text-right font-mono-num">—</td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* REST API Quick Reference */}
      <section className="rounded-2xl border border-[#DDD4C4] bg-[#FFFDF9] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold text-[#12262E]">
            REST API Endpoints
          </h2>
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-[#C44D2C] hover:underline"
          >
            Try live in Estimator <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-4 space-y-2 font-mono-num text-[12.5px]">
          {[
            { method: "GET", path: "/health", desc: "Mandatory evaluator health check (roll_no, problem: 2, commit SHA, DB status)." },
            { method: "POST", path: "/api/estimate", desc: "Accepts workload JSON, returns full recommendation, cost breakdown, elasticity, mixed plan, and 60-mo break-even JSON." },
            { method: "POST", path: "/api/parse-workload", desc: "Optional AI bonus: converts plain-English workload description into structured form JSON." },
            { method: "GET", path: "/api/scenarios", desc: "Lists persisted PostgreSQL scenarios." },
            { method: "POST", path: "/api/scenarios", desc: "Saves a scenario to PostgreSQL and returns its shareable slug ID." },
            { method: "GET", path: "/api/scenarios/{id}", desc: "Fetches one saved scenario by ID or slug." },
            { method: "DELETE", path: "/api/scenarios/{id}", desc: "Deletes a scenario (evaluator role required for seeded showcase entries)." },
          ].map((ep) => (
            <div
              key={`${ep.method}-${ep.path}`}
              className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg border border-[#EAE2D3] bg-[#FBF9F4] px-3.5 py-2.5"
            >
              <span
                className={`w-16 shrink-0 rounded px-2 py-0.5 text-center text-[10.5px] font-semibold ${
                  ep.method === "GET"
                    ? "bg-[#E5F2EE] text-[#196752]"
                    : ep.method === "POST"
                      ? "bg-[#E6EFF7] text-[#1C4E78]"
                      : "bg-[#FBE9EC] text-[#A82438]"
                }`}
              >
                {ep.method}
              </span>
              <code className="font-semibold text-[#12262E] sm:w-56 shrink-0">{ep.path}</code>
              <span className="font-sans text-[13px] text-[#4E5D63]">{ep.desc}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

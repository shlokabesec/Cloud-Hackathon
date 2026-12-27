"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Copy,
  Check,
  Download,
  GitCompare,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import type { SavedScenarioRecord } from "@/lib/types";
import { formatInr } from "@/lib/calculator";
import { exportScenarioToPdf } from "@/lib/export-pdf";
import {
  BreakEvenChart,
  ElasticityChart,
  MixedPlanChart,
  MonthlyCostChart,
} from "@/components/charts/CloudWiseCharts";

export function ScenarioDetailClient({ scenario }: { scenario: SavedScenarioRecord }) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);
  const { estimate } = scenario;

  function copyUrl() {
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function handleDelete() {
    setDeleting(true);
    setDeleteErr(null);
    try {
      const res = await fetch(`/api/scenarios/${scenario.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setDeleteErr(data.error || "Unable to delete scenario.");
      } else {
        router.push("/");
        router.refresh();
      }
    } catch {
      setDeleteErr("Network error while deleting scenario.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1260px] px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#4E5D63] hover:text-[#12262E]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Estimator
        </Link>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            onClick={copyUrl}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9BFAE] bg-[#FFFDF9] px-3 py-1.5 text-[13px] font-medium text-[#12262E] hover:border-[#12262E] cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#196752]" /> Link copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" /> Copy share URL
              </>
            )}
          </button>
          <Link
            href={`/compare?a=${encodeURIComponent(scenario.id)}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1C4E78] bg-[#E6EFF7] px-3 py-1.5 text-[13px] font-semibold text-[#1C4E78] hover:bg-[#1C4E78] hover:text-[#FFFDF9] transition-colors"
          >
            <GitCompare className="h-3.5 w-3.5" /> Compare
          </Link>
          <button
            onClick={() =>
              exportScenarioToPdf(estimate, {
                id: scenario.id,
                shareUrl:
                  typeof window !== "undefined" ? window.location.href : undefined,
                createdAt: scenario.createdAt,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#12262E] px-3 py-1.5 text-[13px] font-semibold text-[#FFFDF9] hover:bg-[#C44D2C] transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export PDF
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E0A9B2] bg-[#FBE9EC] px-3 py-1.5 text-[13px] font-medium text-[#A82438] hover:bg-[#A82438] hover:text-[#FFFDF9] transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </button>
        </div>
      </div>

      {deleteErr && (
        <div className="flex items-center gap-2 rounded-lg border border-[#EBC1C7] bg-[#FBE9EC] px-4 py-2.5 text-[13px] text-[#A82438]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {deleteErr}
        </div>
      )}

      {/* Editorial Banner */}
      <section className="overflow-hidden rounded-2xl border border-[#12262E] bg-[#12262E] text-[#F6F2EA]">
        <div className="h-1.5 bg-[#C44D2C]" />
        <div className="p-6 sm:p-8 flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 font-mono-num text-[11px]">
              <span className="rounded bg-[#C44D2C] px-2 py-0.5 text-[#FFFDF9] uppercase">
                Saved Scenario
              </span>
              <span className="text-[#9FB4BC]">ID: {scenario.id}</span>
              <span className="text-[#9FB4BC]">
                · {new Date(scenario.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
              </span>
            </div>
            <h1 className="mt-2.5 font-display text-3xl sm:text-4xl font-semibold text-[#FFFDF9]">
              {scenario.name}
            </h1>
            {scenario.description && (
              <p className="mt-2 text-[14.5px] leading-relaxed text-[#CBD8DC]">
                {scenario.description}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2 text-[12px] font-mono-num">
              <span className="rounded border border-[#3B5560] bg-[#1B3540] px-2.5 py-1 text-[#DCE6E8]">
                {scenario.workload.users.toLocaleString("en-IN")} users
              </span>
              <span className="rounded border border-[#3B5560] bg-[#1B3540] px-2.5 py-1 text-[#DCE6E8]">
                {estimate.elasticity.peakRps} req/s peak
              </span>
              <span className="rounded border border-[#3B5560] bg-[#1B3540] px-2.5 py-1 text-[#DCE6E8]">
                {scenario.workload.storageGb} GB storage
              </span>
              <span className="rounded border border-[#3B5560] bg-[#1B3540] px-2.5 py-1 text-[#DCE6E8]">
                {scenario.workload.dataOutGb} GB egress
              </span>
              <span className="rounded border border-[#3B5560] bg-[#1B3540] px-2.5 py-1 text-[#DCE6E8]">
                OS Control: {scenario.workload.requiresOsControl ? "Yes" : "No"}
              </span>
              <span className="rounded border border-[#3B5560] bg-[#1B3540] px-2.5 py-1 text-[#DCE6E8]">
                Campus Only: {scenario.workload.mustStayOnCampus ? "Yes" : "No"}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-[#2C4652] bg-[#19313B] p-5 min-w-[240px]">
            <div className="font-mono-num text-[10.5px] uppercase tracking-[0.1em] text-[#9FB4BC]">
              Recommended Architecture
            </div>
            <div className="mt-1 font-display text-2xl font-semibold text-[#F3C969]">
              {estimate.recommendation.headline}
            </div>
            <div className="mt-1 text-[12.5px] text-[#DCE6E8]">
              {estimate.recommendation.serviceSubtype}
            </div>
            <div className="mt-3 pt-3 border-t border-[#2C4652] flex justify-between items-baseline">
              <span className="text-[12px] text-[#9FB4BC]">Lowest cost</span>
              <span className="font-mono-num text-[16px] font-semibold text-[#FFFDF9]">
                {formatInr(estimate.recommendation.cheapestMonthlyInr)}/mo
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Rationale */}
      <section className="rounded-2xl border border-[#DDD4C4] bg-[#FFFDF9] p-6">
        <h2 className="font-display text-xl font-semibold text-[#12262E]">
          Decision Rationale
        </h2>
        <ul className="mt-3 space-y-2 text-[14px] text-[#35464D]">
          {estimate.recommendation.rationale.map((line, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[#C44D2C] shrink-0" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
        {estimate.recommendation.tradeoffNote && (
          <p className="mt-3 rounded-lg border border-[#E5D39E] bg-[#FBF3DF] px-3.5 py-2.5 text-[13px] text-[#7A540E]">
            {estimate.recommendation.tradeoffNote}
          </p>
        )}
      </section>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#DDD4C4] bg-[#FFFDF9] p-5">
          <h3 className="font-display text-xl font-semibold text-[#12262E]">
            Monthly Cost Breakdown
          </h3>
          <div className="mt-3">
            <MonthlyCostChart costs={estimate.costs} />
          </div>
        </section>

        <section className="rounded-2xl border border-[#DDD4C4] bg-[#FFFDF9] p-5">
          <h3 className="font-display text-xl font-semibold text-[#12262E]">
            24-Hour Elasticity ({estimate.elasticity.slaBreachCount} breaches)
          </h3>
          <div className="mt-3">
            <ElasticityChart sim={estimate.elasticity} />
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#DDD4C4] bg-[#FFFDF9] p-5">
          <h3 className="font-display text-xl font-semibold text-[#12262E]">
            Mixed Plan Optimizer ({estimate.mixedPlan.reservedCount}R + burst)
          </h3>
          <div className="mt-3">
            <MixedPlanChart mixed={estimate.mixedPlan} />
          </div>
        </section>

        <section className="rounded-2xl border border-[#DDD4C4] bg-[#FFFDF9] p-5">
          <h3 className="font-display text-xl font-semibold text-[#12262E]">
            60-Month On-Premise Break-Even
          </h3>
          <div className="mt-3">
            <BreakEvenChart breakEven={estimate.breakEven} />
          </div>
        </section>
      </div>

      {/* Itemized Table */}
      <section className="rounded-2xl border border-[#DDD4C4] bg-[#FFFDF9] p-5 overflow-x-auto">
        <h3 className="font-display text-xl font-semibold text-[#12262E] mb-3">
          Itemized ABES Cloud Ledger
        </h3>
        <table className="w-full min-w-[640px] border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-y border-[#DDD4C4] bg-[#F6F2EA] font-mono-num text-[11px] uppercase tracking-[0.06em] text-[#4E5D63]">
              <th className="py-2.5 px-3">Option</th>
              <th className="py-2.5 px-3 text-right">Compute</th>
              <th className="py-2.5 px-3 text-right">Storage</th>
              <th className="py-2.5 px-3 text-right">Transfer</th>
              <th className="py-2.5 px-3 text-right">Upkeep</th>
              <th className="py-2.5 px-3 text-right">Total / mo</th>
            </tr>
          </thead>
          <tbody>
            {estimate.costs.map((c) => (
              <tr key={c.id} className="border-b border-[#ECE4D6]">
                <td className="py-2.5 px-3">
                  <div className="font-semibold text-[#12262E]">{c.label}</div>
                  <div className="text-[11.5px] text-[#5C6B70]">{c.tierNote}</div>
                </td>
                <td className="py-2.5 px-3 text-right font-mono-num">{formatInr(c.computeInr)}</td>
                <td className="py-2.5 px-3 text-right font-mono-num">{formatInr(c.storageInr)}</td>
                <td className="py-2.5 px-3 text-right font-mono-num">{formatInr(c.transferInr)}</td>
                <td className="py-2.5 px-3 text-right font-mono-num">{formatInr(c.upkeepInr)}</td>
                <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-[#12262E]">
                  {formatInr(c.totalMonthlyInr)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

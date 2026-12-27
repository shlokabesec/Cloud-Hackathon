"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Download,
  BookmarkCheck,
  AlertTriangle,
  ArrowRight,
  GitCompare,
  SlidersHorizontal,
  CheckCircle2,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { WORKLOAD_TEMPLATES } from "@/lib/templates";
import { formatInr, runCloudWiseEstimate } from "@/lib/calculator";
import type { SavedScenarioRecord, WorkloadInput } from "@/lib/types";
import { exportScenarioToPdf } from "@/lib/export-pdf";
import {
  BreakEvenChart,
  ElasticityChart,
  MixedPlanChart,
  MonthlyCostChart,
} from "@/components/charts/CloudWiseCharts";

interface Props {
  initialScenarios: SavedScenarioRecord[];
}

export function CloudWiseWorkbench({ initialScenarios }: Props) {
  const [workload, setWorkload] = useState<WorkloadInput>({
    ...WORKLOAD_TEMPLATES[1].workload,
  });
  const [savedScenarios, setSavedScenarios] =
    useState<SavedScenarioRecord[]>(initialScenarios);
  const [prompt, setPrompt] = useState("");
  const [parsing, setParsing] = useState(false);
  const [parseFeedback, setParseFeedback] = useState<{
    engine: string;
    notes: string[];
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveToast, setSaveToast] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showHourlyGrid, setShowHourlyGrid] = useState(false);
  const [curveMultiplier, setCurveMultiplier] = useState(1);
  const [baseCurve, setBaseCurve] = useState<number[]>([
    ...WORKLOAD_TEMPLATES[1].workload.hourlyRps,
  ]);

  const estimate = useMemo(() => runCloudWiseEstimate(workload), [workload]);
  const maxRps = Math.max(...workload.hourlyRps, 1);

  function loadTemplate(id: string) {
    const found = WORKLOAD_TEMPLATES.find((t) => t.id === id);
    if (!found) return;
    setWorkload({
      ...found.workload,
      hourlyRps: [...found.workload.hourlyRps],
    });
    setBaseCurve([...found.workload.hourlyRps]);
    setCurveMultiplier(1);
    setParseFeedback(null);
    setSaveToast(null);
    setErrorMsg(null);
  }

  function applyMultiplier(next: number) {
    setCurveMultiplier(next);
    setWorkload((prev) => ({
      ...prev,
      hourlyRps: baseCurve.map((v) => Math.max(1, Math.round(v * next))),
    }));
  }

  function updateHourValue(hour: number, value: number) {
    const safe = Math.max(0, Math.min(100000, Math.round(value || 0)));
    setWorkload((prev) => {
      const next = [...prev.hourlyRps];
      next[hour] = safe;
      setBaseCurve(next);
      return { ...prev, hourlyRps: next };
    });
    setCurveMultiplier(1);
  }

  async function handleParseEnglish(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim()) return;
    setParsing(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/parse-workload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const data = (await res.json()) as {
        workload?: WorkloadInput;
        engine?: string;
        summaryNotes?: string[];
        error?: string;
      };
      if (!res.ok || !data.workload) {
        setErrorMsg(data.error || "Could not interpret workload prompt.");
      } else {
        setWorkload(data.workload);
        setBaseCurve([...data.workload.hourlyRps]);
        setCurveMultiplier(1);
        setParseFeedback({
          engine: data.engine || "deterministic-nlp",
          notes: data.summaryNotes || [],
        });
      }
    } catch {
      setErrorMsg("Failed to reach /api/parse-workload.");
    } finally {
      setParsing(false);
    }
  }

  async function handleSaveScenario() {
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(workload),
      });
      const data = (await res.json()) as {
        scenario?: SavedScenarioRecord;
        error?: string;
      };
      if (!res.ok || !data.scenario) {
        setErrorMsg(data.error || "Could not save scenario to database.");
      } else {
        setSavedScenarios((prev) => [data.scenario!, ...prev]);
        setSaveToast({ id: data.scenario.id, name: data.scenario.name });
      }
    } catch {
      setErrorMsg("Network error saving scenario.");
    } finally {
      setSaving(false);
    }
  }

  function handleCopyShare(id: string) {
    const url = `${window.location.origin}/scenario/${id}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Editorial Hero Strip */}
      <section className="relative overflow-hidden rounded-2xl border border-[#DDD4C4] bg-[#FFFDF9] p-6 sm:p-8 lg:p-10">
        <div
          className="pointer-events-none absolute right-0 top-0 h-full w-1/3 blueprint-dots opacity-55 hidden lg:block"
          aria-hidden="true"
        />
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E5C9BE] bg-[#FCECE6] px-3 py-1 font-mono-num text-[11px] font-medium uppercase tracking-[0.1em] text-[#A83E21]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#C44D2C]" />
            Problem 2 · ABES Cloud Economics Advisor
          </div>
          <h1 className="mt-4 font-display text-3xl sm:text-4xl lg:text-[46px] font-semibold leading-[1.08] tracking-[-0.025em] text-[#12262E]">
            Price, right-size, and justify your cloud architecture before deploying a single VM.
          </h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#4E5D63]">
            Model 24-hour traffic curves against the fictional{" "}
            <span className="font-semibold text-[#12262E]">ABES Cloud</span> rate card. Compare IaaS, PaaS, SaaS, and on-premise TCO, spot SLA breaches from the 1-hour scale-up delay, and optimize reserved-plus-burst capacity.
          </p>

          {/* Preset Templates */}
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="mr-1 font-mono-num text-[11px] uppercase tracking-[0.08em] text-[#5C6B70]">
              Presets:
            </span>
            {WORKLOAD_TEMPLATES.map((tpl) => {
              const active = workload.name === tpl.workload.name;
              return (
                <button
                  key={tpl.id}
                  onClick={() => loadTemplate(tpl.id)}
                  className={`rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors cursor-pointer ${
                    active
                      ? "border-[#12262E] bg-[#12262E] text-[#FFFDF9]"
                      : "border-[#D6CCB9] bg-[#F6F2EA] text-[#2B3B41] hover:border-[#C44D2C] hover:text-[#C44D2C]"
                  }`}
                >
                  {tpl.label}
                  <span
                    className={`ml-1.5 text-[10.5px] ${
                      active ? "text-[#F3C969]" : "text-[#7A8488]"
                    }`}
                  >
                    {tpl.badge}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Plain-English AI Workload Parser */}
      <section className="mt-5 rounded-xl border border-[#DDD4C4] bg-[#EDE6D8] p-4 sm:p-5">
        <form
          onSubmit={handleParseEnglish}
          className="flex flex-col gap-3 md:flex-row md:items-center"
        >
          <div className="flex items-center gap-2 md:w-52 shrink-0">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#12262E] text-[#F3C969]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <div className="text-[13px] font-semibold text-[#12262E]">
                Plain-English Brief
              </div>
              <div className="font-mono-num text-[10.5px] text-[#4E5D63]">
                AI bonus auto-fill
              </div>
            </div>
          </div>
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder='Try: "Food delivery app for 3000 students, 200 GB storage, 500 GB egress, evening spikes, no OS control"'
            className="flex-1 rounded-lg border border-[#C9BFAE] bg-[#FFFDF9] px-3.5 py-2.5 text-[13.5px] text-[#12262E] placeholder:text-[#848E91] outline-none focus:border-[#C44D2C]"
          />
          <button
            type="submit"
            disabled={parsing || !prompt.trim()}
            className="rounded-lg bg-[#C44D2C] px-4 py-2.5 text-[13.5px] font-semibold text-[#FFFDF9] hover:bg-[#A63E21] transition-colors disabled:opacity-55 shrink-0 cursor-pointer"
          >
            {parsing ? "Parsing…" : "Fill workload"}
          </button>
        </form>
        {parseFeedback && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px] text-[#2F4147]">
            <span className="rounded bg-[#E5F2EE] border border-[#BFD9D0] px-2 py-0.5 font-mono-num text-[10.5px] font-medium text-[#196752]">
              {parseFeedback.engine === "huggingface"
                ? "Hugging Face API"
                : "Local NLP Parser"}
            </span>
            {parseFeedback.notes.map((n, i) => (
              <span key={i} className="text-[#4E5D63]">
                · {n}
              </span>
            ))}
          </div>
        )}
      </section>

      {errorMsg && (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#EBC1C7] bg-[#FBE9EC] px-4 py-3 text-[13.5px] text-[#A82438]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {errorMsg}
        </div>
      )}

      {saveToast && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#BFD9D0] bg-[#E5F2EE] px-4 py-3 text-[13.5px] text-[#145242]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              Saved <strong className="font-semibold">{saveToast.name}</strong> to PostgreSQL.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleCopyShare(saveToast.id)}
              className="inline-flex items-center gap-1 rounded border border-[#9DC6B8] bg-[#FFFDF9] px-2.5 py-1 text-[12px] font-medium text-[#196752] hover:bg-[#F6F2EA] cursor-pointer"
            >
              {copiedId === saveToast.id ? (
                <>
                  <Check className="h-3.5 w-3.5" /> Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Copy URL
                </>
              )}
            </button>
            <Link
              href={`/scenario/${saveToast.id}`}
              className="inline-flex items-center gap-1 rounded bg-[#196752] px-2.5 py-1 text-[12px] font-medium text-[#FFFDF9] hover:bg-[#124D3E]"
            >
              Open share page <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Main Studio Grid */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left Column: Workload Form */}
        <aside className="lg:col-span-4 rounded-2xl border border-[#DDD4C4] bg-[#FFFDF9] p-5 lg:sticky lg:top-22">
          <div className="flex items-center justify-between border-b border-[#EAE2D3] pb-3.5">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[#C44D2C]" />
              <h2 className="font-display text-[20px] font-semibold text-[#12262E]">
                Workload Profile
              </h2>
            </div>
            <span className="font-mono-num text-[10.5px] uppercase tracking-[0.08em] text-[#5C6B70]">
              30-day model
            </span>
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <label className="block text-[12px] font-semibold uppercase tracking-[0.06em] text-[#4E5D63]">
                Scenario name
              </label>
              <input
                type="text"
                value={workload.name || ""}
                onChange={(e) =>
                  setWorkload((prev) => ({ ...prev, name: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-[#CFC5B4] bg-[#FBF9F4] px-3 py-2 text-[14px] text-[#12262E] outline-none focus:border-[#12262E]"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4E5D63]">
                  Users
                </label>
                <input
                  type="number"
                  min={1}
                  max={1000000}
                  value={workload.users}
                  onChange={(e) =>
                    setWorkload((prev) => ({
                      ...prev,
                      users: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-[#CFC5B4] bg-[#FBF9F4] px-2.5 py-2 font-mono-num text-[13.5px] text-[#12262E] outline-none focus:border-[#12262E]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4E5D63]">
                  Storage GB
                </label>
                <input
                  type="number"
                  min={0}
                  value={workload.storageGb}
                  onChange={(e) =>
                    setWorkload((prev) => ({
                      ...prev,
                      storageGb: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-[#CFC5B4] bg-[#FBF9F4] px-2.5 py-2 font-mono-num text-[13.5px] text-[#12262E] outline-none focus:border-[#12262E]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-[0.05em] text-[#4E5D63]">
                  Data Out GB
                </label>
                <input
                  type="number"
                  min={0}
                  value={workload.dataOutGb}
                  onChange={(e) =>
                    setWorkload((prev) => ({
                      ...prev,
                      dataOutGb: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="mt-1 w-full rounded-lg border border-[#CFC5B4] bg-[#FBF9F4] px-2.5 py-2 font-mono-num text-[13.5px] text-[#12262E] outline-none focus:border-[#12262E]"
                />
              </div>
            </div>

            {/* IaaS VM Tier Selector */}
            <div>
              <label className="block text-[12px] font-semibold uppercase tracking-[0.06em] text-[#4E5D63]">
                IaaS VM size comparison
              </label>
              <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                {(
                  [
                    { id: "auto", label: "Auto" },
                    { id: "iaas-small", label: "Small" },
                    { id: "iaas-medium", label: "Medium" },
                    { id: "iaas-large", label: "Large" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setWorkload((prev) => ({ ...prev, preferredIaasTier: opt.id }))
                    }
                    className={`rounded-md border py-1.5 text-[12px] font-medium transition-colors cursor-pointer ${
                      (workload.preferredIaasTier || "auto") === opt.id
                        ? "border-[#1C4E78] bg-[#1C4E78] text-[#FFFDF9]"
                        : "border-[#D6CCB9] bg-[#F6F2EA] text-[#35464D] hover:border-[#1C4E78]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Governance Toggles */}
            <div className="space-y-2.5 border-t border-[#EAE2D3] pt-3.5">
              <label className="flex items-start gap-2.5 rounded-lg border border-[#E5DEC9] bg-[#FBF9F4] p-2.5 cursor-pointer hover:border-[#C44D2C]/50">
                <input
                  type="checkbox"
                  checked={workload.requiresOsControl}
                  onChange={(e) =>
                    setWorkload((prev) => ({
                      ...prev,
                      requiresOsControl: e.target.checked,
                    }))
                  }
                  className="mt-0.5 h-4 w-4 accent-[#C44D2C]"
                />
                <div className="leading-snug">
                  <div className="text-[13px] font-semibold text-[#12262E]">
                    OS-level control required
                  </div>
                  <div className="text-[11.5px] text-[#5C6B70]">
                    Root SSH, custom kernel modules, or bespoke VM daemons
                  </div>
                </div>
              </label>

              <label className="flex items-start gap-2.5 rounded-lg border border-[#E5DEC9] bg-[#FBF9F4] p-2.5 cursor-pointer hover:border-[#C44D2C]/50">
                <input
                  type="checkbox"
                  checked={workload.mustStayOnCampus}
                  onChange={(e) =>
                    setWorkload((prev) => ({
                      ...prev,
                      mustStayOnCampus: e.target.checked,
                    }))
                  }
                  className="mt-0.5 h-4 w-4 accent-[#C44D2C]"
                />
                <div className="leading-snug">
                  <div className="text-[13px] font-semibold text-[#12262E]">
                    Data must stay on campus
                  </div>
                  <div className="text-[11.5px] text-[#5C6B70]">
                    Triggers Private or Hybrid deployment rules
                  </div>
                </div>
              </label>

              <label className="flex items-start gap-2.5 rounded-lg border border-[#E5DEC9] bg-[#FBF9F4] p-2.5 cursor-pointer hover:border-[#196752]/50">
                <input
                  type="checkbox"
                  checked={Boolean(workload.sharedConsortium)}
                  onChange={(e) =>
                    setWorkload((prev) => ({
                      ...prev,
                      sharedConsortium: e.target.checked,
                    }))
                  }
                  className="mt-0.5 h-4 w-4 accent-[#196752]"
                />
                <div className="leading-snug">
                  <div className="text-[13px] font-semibold text-[#12262E]">
                    Shared college consortium
                  </div>
                  <div className="text-[11.5px] text-[#5C6B70]">
                    Joint governance across partner campuses (Community Cloud)
                  </div>
                </div>
              </label>
            </div>

            {/* 24-Hour Curve Sparkline + Scale Slider */}
            <div className="border-t border-[#EAE2D3] pt-3.5">
              <div className="flex items-center justify-between">
                <label className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#4E5D63]">
                  24-hour traffic curve
                </label>
                <span className="font-mono-num text-[11.5px] text-[#C44D2C] font-medium">
                  Peak {estimate.elasticity.peakRps} req/s
                </span>
              </div>

              {/* Interactive bar preview */}
              <div className="mt-2 flex h-20 items-end gap-[2px] rounded-lg border border-[#E5DEC9] bg-[#F6F2EA] p-2">
                {workload.hourlyRps.map((rps, hour) => {
                  const pct = Math.max(6, Math.round((rps / maxRps) * 100));
                  const isBreach = estimate.elasticity.slaBreachHours.includes(hour);
                  return (
                    <div
                      key={hour}
                      className="flex-1 flex flex-col justify-end h-full group relative"
                      title={`${String(hour).padStart(2, "0")}:00 — ${rps} req/s${isBreach ? " (SLA breach)" : ""}`}
                    >
                      <div
                        className={`w-full rounded-t-[2px] transition-all ${
                          isBreach
                            ? "bg-[#A82438]"
                            : "bg-[#12262E]/75 group-hover:bg-[#C44D2C]"
                        }`}
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="mt-2.5 flex items-center justify-between text-[11.5px] text-[#4E5D63]">
                <span>Scale traffic intensity</span>
                <span className="font-mono-num font-semibold text-[#12262E]">
                  {curveMultiplier.toFixed(1)}×
                </span>
              </div>
              <input
                type="range"
                min={0.3}
                max={3.0}
                step={0.1}
                value={curveMultiplier}
                onChange={(e) => applyMultiplier(parseFloat(e.target.value))}
                className="mt-1 w-full"
              />

              <button
                type="button"
                onClick={() => setShowHourlyGrid((s) => !s)}
                className="mt-2 flex w-full items-center justify-between rounded-md border border-[#E0D6C5] bg-[#FBF9F4] px-3 py-1.5 text-[12px] font-medium text-[#35464D] hover:border-[#12262E] cursor-pointer"
              >
                <span>Edit exact 24 hourly req/s values</span>
                {showHourlyGrid ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>

              {showHourlyGrid && (
                <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                  {workload.hourlyRps.map((rps, hour) => (
                    <label
                      key={hour}
                      className="rounded border border-[#E5DEC9] bg-[#FBF9F4] px-1.5 py-1 text-[10px] text-[#5C6B70]"
                    >
                      <span className="font-mono-num block">
                        {String(hour).padStart(2, "0")}:00
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={rps}
                        onChange={(e) =>
                          updateHourValue(hour, Number(e.target.value))
                        }
                        className="w-full bg-transparent font-mono-num text-[12px] font-medium text-[#12262E] outline-none"
                      />
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleSaveScenario}
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#12262E] py-2.5 text-[13.5px] font-semibold text-[#FFFDF9] hover:bg-[#196752] transition-colors disabled:opacity-60 cursor-pointer"
              >
                <BookmarkCheck className="h-4 w-4" />
                {saving ? "Saving to Postgres…" : "Save & get shareable URL"}
              </button>
              <button
                type="button"
                onClick={() => exportScenarioToPdf(estimate)}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#C9BFAE] bg-[#F6F2EA] py-2 text-[13px] font-semibold text-[#12262E] hover:border-[#C44D2C] hover:text-[#C44D2C] transition-colors cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Export PDF Report
              </button>
            </div>
          </div>
        </aside>

        {/* Right Column: Live Results & Analytics */}
        <div className="lg:col-span-8 space-y-6">
          {/* Recommendation Verdict Masthead */}
          <section className="overflow-hidden rounded-2xl border border-[#12262E] bg-[#12262E] text-[#F6F2EA]">
            <div className="h-1.5 w-full bg-[#C44D2C]" />
            <div className="p-6 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#C44D2C] px-2 py-0.5 font-mono-num text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#FFFDF9]">
                      Recommendation
                    </span>
                    {estimate.recommendation.rulesTriggered
                      .filter((r) => r.matched && r.category !== "economics")
                      .map((r) => (
                        <span
                          key={r.id}
                          className="rounded border border-[#3B5560] bg-[#1B3540] px-2 py-0.5 font-mono-num text-[10.5px] text-[#DCE6E8]"
                        >
                          {r.id}
                        </span>
                      ))}
                  </div>
                  <h2 className="mt-2.5 font-display text-3xl sm:text-[36px] font-semibold tracking-[-0.02em] text-[#FFFDF9]">
                    {estimate.recommendation.headline}
                  </h2>
                  <p className="mt-1 text-[14px] text-[#CBD8DC]">
                    {estimate.recommendation.serviceSubtype} · Evaluated with{" "}
                    {estimate.recommendation.selectedIaasTierLabel} baseline
                  </p>
                </div>

                <div className="rounded-xl border border-[#2C4652] bg-[#19313B] px-4 py-3 text-right">
                  <div className="font-mono-num text-[10.5px] uppercase tracking-[0.08em] text-[#9FB4BC]">
                    Lowest Monthly Cost
                  </div>
                  <div className="mt-0.5 font-display text-2xl font-semibold text-[#F3C969]">
                    {formatInr(estimate.recommendation.cheapestMonthlyInr)}
                  </div>
                  <div className="text-[11.5px] text-[#CBD8DC]">
                    {estimate.recommendation.cheapestModelLabel}
                  </div>
                </div>
              </div>

              <ul className="mt-4 space-y-1.5 border-t border-[#28424D] pt-4 text-[13.5px] leading-relaxed text-[#E2ECEE]">
                {estimate.recommendation.rationale.map((line, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F3C969]" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>

              {estimate.recommendation.tradeoffNote && (
                <div className="mt-4 rounded-lg border border-[#4C3F28] bg-[#2C281E] px-3.5 py-2.5 text-[12.5px] text-[#F4DDA1]">
                  <strong className="font-semibold">Cost vs Fit note:</strong>{" "}
                  {estimate.recommendation.tradeoffNote}
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="font-mono-num text-[11px] text-[#9FB4BC]">
                  Target util {estimate.elasticity.targetUtilisationPct}% · Min{" "}
                  {estimate.elasticity.minimumInstances} inst · Scale-up delay{" "}
                  {estimate.elasticity.scaleUpDelayHours} hr
                </span>
                <Link
                  href="/how-we-decide"
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#F3C969] hover:underline"
                >
                  Inspect every decision rule <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </section>

          {/* 4-Card KPI Strip */}
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-[#DDD4C4] bg-[#FFFDF9] p-4">
              <div className="font-mono-num text-[10.5px] uppercase tracking-[0.06em] text-[#5C6B70]">
                Waste Avoided
              </div>
              <div className="mt-1 font-display text-2xl font-semibold text-[#196752]">
                {estimate.elasticity.overProvisioningWastePct}%
              </div>
              <div className="mt-0.5 text-[11.5px] text-[#4E5D63]">
                vs fixed {estimate.elasticity.peakInstances}-VM peak
              </div>
            </div>
            <div className="rounded-xl border border-[#DDD4C4] bg-[#FFFDF9] p-4">
              <div className="font-mono-num text-[10.5px] uppercase tracking-[0.06em] text-[#5C6B70]">
                Scaling Savings
              </div>
              <div className="mt-1 font-display text-2xl font-semibold text-[#12262E]">
                {formatInr(estimate.elasticity.monthlySavingsByScalingInr)}
              </div>
              <div className="mt-0.5 text-[11.5px] text-[#4E5D63]">saved per month</div>
            </div>
            <div className="rounded-xl border border-[#DDD4C4] bg-[#FFFDF9] p-4">
              <div className="font-mono-num text-[10.5px] uppercase tracking-[0.06em] text-[#5C6B70]">
                SLA Breach Hours
              </div>
              <div
                className={`mt-1 font-display text-2xl font-semibold ${
                  estimate.elasticity.slaBreachCount > 0
                    ? "text-[#A82438]"
                    : "text-[#196752]"
                }`}
              >
                {estimate.elasticity.slaBreachCount} / 24
              </div>
              <div className="mt-0.5 text-[11.5px] text-[#4E5D63]">
                1-hr warm-up lag
              </div>
            </div>
            <div className="rounded-xl border border-[#DDD4C4] bg-[#FFFDF9] p-4">
              <div className="font-mono-num text-[10.5px] uppercase tracking-[0.06em] text-[#5C6B70]">
                Burst Ratio
              </div>
              <div className="mt-1 font-display text-2xl font-semibold text-[#1C4E78]">
                {estimate.elasticity.burstRatio}×
              </div>
              <div className="mt-0.5 text-[11.5px] text-[#4E5D63]">
                avg {Math.round(estimate.elasticity.avgRps)} → {estimate.elasticity.peakRps} req/s
              </div>
            </div>
          </section>

          {/* Monthly Cost Comparison Chart & Ledger Table */}
          <section className="rounded-2xl border border-[#DDD4C4] bg-[#FFFDF9] p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="font-mono-num text-[10.5px] uppercase tracking-[0.12em] text-[#C44D2C]">
                  30-Day ABES Cloud Rate Card
                </p>
                <h3 className="mt-0.5 font-display text-2xl font-semibold text-[#12262E]">
                  Monthly Cost Breakdown
                </h3>
              </div>
              <span className="text-[12px] text-[#5C6B70]">
                Compute, storage (₹2/GB), transfer (₹5/GB) & upkeep shown separately
              </span>
            </div>

            <div className="mt-4">
              <MonthlyCostChart costs={estimate.costs} />
            </div>

            <div className="mt-5 overflow-x-auto">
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
                  {estimate.costs.map((c) => {
                    const isCheapest = c.id === estimate.recommendation.cheapestModelId;
                    return (
                      <tr
                        key={c.id}
                        className={`border-b border-[#ECE4D6] ${
                          isCheapest ? "bg-[#E5F2EE]/55" : "hover:bg-[#FBF9F4]"
                        }`}
                      >
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2 font-semibold text-[#12262E]">
                            {c.label}
                            {isCheapest && (
                              <span className="rounded bg-[#196752] px-1.5 py-0.5 font-mono-num text-[9.5px] uppercase text-[#FFFDF9]">
                                Lowest
                              </span>
                            )}
                          </div>
                          <div className="text-[11.5px] text-[#5C6B70]">
                            {c.tierNote} · {c.unitCountLabel}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num">
                          {formatInr(c.computeInr)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num">
                          {formatInr(c.storageInr)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num">
                          {formatInr(c.transferInr)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num">
                          {formatInr(c.upkeepInr)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-[#12262E]">
                          {formatInr(c.totalMonthlyInr)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* 24-Hour Elasticity Simulator */}
          <section className="rounded-2xl border border-[#DDD4C4] bg-[#FFFDF9] p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="font-mono-num text-[10.5px] uppercase tracking-[0.12em] text-[#196752]">
                  Elastic Scaling Simulation · {estimate.elasticity.instanceLabel}
                </p>
                <h3 className="mt-0.5 font-display text-2xl font-semibold text-[#12262E]">
                  24-Hour Capacity vs Fixed Peak
                </h3>
              </div>
              <span className="font-mono-num text-[11.5px] text-[#5C6B70]">
                {estimate.elasticity.effectiveCapacityPerInstanceRps} req/s eff. capacity / VM (70%)
              </span>
            </div>

            <div className="mt-4">
              <ElasticityChart sim={estimate.elasticity} />
            </div>

            {estimate.elasticity.slaBreachHours.length > 0 ? (
              <div className="mt-4 rounded-xl border border-[#EBC1C7] bg-[#FBE9EC] p-3.5">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-[#A82438]">
                  <AlertTriangle className="h-4 w-4" />
                  {estimate.elasticity.slaBreachCount} SLA breach hour
                  {estimate.elasticity.slaBreachCount > 1 ? "s" : ""} caused by{" "}
                  {estimate.elasticity.scaleUpDelayHours}-hour scale-up delay
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {estimate.elasticity.hourly
                    .filter((h) => h.isSlaBreach)
                    .map((h) => (
                      <span
                        key={h.hour}
                        className="rounded border border-[#E0A9B2] bg-[#FFFDF9] px-2 py-0.5 font-mono-num text-[11px] text-[#A82438]"
                      >
                        {h.label} ({h.runningInstances}/{h.neededInstances} VMs · −
                        {h.breachDeficitRps} req/s)
                      </span>
                    ))}
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-[#BFD9D0] bg-[#E5F2EE] p-3.5 text-[13px] font-medium text-[#196752]">
                Zero SLA breaches across all 24 hours — capacity keeps pace with demand even with the 1-hour scale-up delay.
              </div>
            )}
          </section>

          {/* Bonus Lab Grid: Mixed Plan Optimizer + 60-Month Break-Even */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <section className="rounded-2xl border border-[#DDD4C4] bg-[#FFFDF9] p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="inline-block rounded bg-[#E6EFF7] px-2 py-0.5 font-mono-num text-[10px] font-semibold uppercase tracking-[0.08em] text-[#1C4E78]">
                    Bonus · Mixed Optimizer
                  </span>
                  <h3 className="mt-1.5 font-display text-xl font-semibold text-[#12262E]">
                    Reserved Base + Burst Mix
                  </h3>
                </div>
                <div className="text-right">
                  <div className="font-mono-num text-[18px] font-semibold text-[#1C4E78]">
                    {estimate.mixedPlan.reservedCount}R + burst
                  </div>
                  <div className="text-[11px] text-[#5C6B70]">
                    {formatInr(estimate.mixedPlan.totalMonthlyInr)}/mo
                  </div>
                </div>
              </div>
              <p className="mt-1.5 text-[12.5px] text-[#4E5D63]">
                Saves{" "}
                <strong className="text-[#196752]">
                  {formatInr(estimate.mixedPlan.savingsVsOnDemandInr)}
                </strong>{" "}
                vs pure On-Demand and{" "}
                <strong className="text-[#196752]">
                  {formatInr(estimate.mixedPlan.savingsVsReservedInr)}
                </strong>{" "}
                vs pure Reserved on {estimate.mixedPlan.tierLabel}.
              </p>
              <div className="mt-3">
                <MixedPlanChart mixed={estimate.mixedPlan} />
              </div>
            </section>

            <section className="rounded-2xl border border-[#DDD4C4] bg-[#FFFDF9] p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="inline-block rounded bg-[#F1ECF4] px-2 py-0.5 font-mono-num text-[10px] font-semibold uppercase tracking-[0.08em] text-[#5D4A68]">
                    Bonus · 60-Month TCO
                  </span>
                  <h3 className="mt-1.5 font-display text-xl font-semibold text-[#12262E]">
                    On-Premise Break-Even
                  </h3>
                </div>
                <div className="text-right">
                  <div className="font-mono-num text-[18px] font-semibold text-[#5D4A68]">
                    {estimate.breakEven.crossoverMonths.vsOnDemand
                      ? `Month ${estimate.breakEven.crossoverMonths.vsOnDemand}`
                      : "> 60 mo"}
                  </div>
                  <div className="text-[11px] text-[#5C6B70]">vs On-Demand</div>
                </div>
              </div>
              <p className="mt-1.5 text-[12.5px] text-[#4E5D63]">
                {estimate.breakEven.onPremiseServers}× server CapEx (
                {formatInr(estimate.breakEven.oneTimeCapexInr)}) +{" "}
                {formatInr(estimate.breakEven.monthlyUpkeepInr)}/mo upkeep. Breaks even vs PaaS:{" "}
                <strong className="text-[#12262E]">
                  {estimate.breakEven.crossoverMonths.vsPaas
                    ? `Month ${estimate.breakEven.crossoverMonths.vsPaas}`
                    : "> 60 mo"}
                </strong>
                .
              </p>
              <div className="mt-3">
                <BreakEvenChart breakEven={estimate.breakEven} />
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* Saved Scenarios Vault */}
      <section className="mt-8 rounded-2xl border border-[#DDD4C4] bg-[#FFFDF9] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono-num text-[10.5px] uppercase tracking-[0.12em] text-[#196752]">
              Persistent Cloud Database · PostgreSQL
            </p>
            <h2 className="mt-0.5 font-display text-2xl font-semibold text-[#12262E]">
              Saved Scenarios ({savedScenarios.length})
            </h2>
          </div>
          <Link
            href="/compare"
            className="inline-flex items-center gap-2 rounded-lg border border-[#12262E] bg-[#12262E] px-4 py-2 text-[13px] font-semibold text-[#FFFDF9] hover:bg-[#C44D2C] hover:border-[#C44D2C] transition-colors"
          >
            <GitCompare className="h-4 w-4" />
            Compare any two
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          {savedScenarios.slice(0, 8).map((sc) => (
            <div
              key={sc.id}
              className="flex flex-col justify-between rounded-xl border border-[#E2D9C8] bg-[#FBF9F4] p-4 hover:border-[#C44D2C] transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-[#EDE6D8] px-2 py-0.5 font-mono-num text-[10px] font-medium uppercase text-[#4E5D63]">
                    {sc.estimate.recommendation.serviceModel} ·{" "}
                    {sc.estimate.recommendation.deploymentModel}
                  </span>
                  {sc.isSeeded && (
                    <span className="text-[10px] font-mono-num text-[#196752]">
                      SEED
                    </span>
                  )}
                </div>
                <h3 className="mt-2 font-display text-[17px] font-semibold leading-snug text-[#12262E]">
                  {sc.name}
                </h3>
                <p className="mt-1 font-mono-num text-[12px] text-[#4E5D63]">
                  {sc.workload.users.toLocaleString("en-IN")} users ·{" "}
                  {sc.estimate.elasticity.peakRps} req/s peak
                </p>
                <p className="mt-0.5 font-mono-num text-[13.5px] font-semibold text-[#196752]">
                  {formatInr(sc.estimate.recommendation.cheapestMonthlyInr)}/mo lowest
                </p>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[#EAE2D3] pt-2.5">
                <Link
                  href={`/scenario/${sc.id}`}
                  className="text-[12.5px] font-semibold text-[#C44D2C] hover:underline"
                >
                  Open share URL →
                </Link>
                <button
                  onClick={() => handleCopyShare(sc.id)}
                  className="text-[#5C6B70] hover:text-[#12262E] cursor-pointer"
                  title="Copy share link"
                >
                  {copiedId === sc.id ? (
                    <Check className="h-3.5 w-3.5 text-[#196752]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

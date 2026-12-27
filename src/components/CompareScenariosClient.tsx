"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LineChart,
  Line,
} from "recharts";
import { ArrowUpRight } from "lucide-react";
import type { SavedScenarioRecord } from "@/lib/types";
import { formatInr } from "@/lib/calculator";

interface Props {
  scenarios: SavedScenarioRecord[];
  initialA?: string;
  initialB?: string;
}

export function CompareScenariosClient({ scenarios, initialA, initialB }: Props) {
  const [idA, setIdA] = useState(
    initialA && scenarios.some((s) => s.id === initialA)
      ? initialA
      : scenarios[0]?.id || ""
  );
  const [idB, setIdB] = useState(
    initialB && scenarios.some((s) => s.id === initialB)
      ? initialB
      : scenarios[1]?.id || scenarios[0]?.id || ""
  );

  const a = scenarios.find((s) => s.id === idA);
  const b = scenarios.find((s) => s.id === idB);

  const costDiffData = useMemo(() => {
    if (!a || !b) return [];
    return a.estimate.costs.map((costA, idx) => ({
      model: costA.label
        .replace(" App Platform", "")
        .replace(" Subscription", "")
        .replace(" (Optimal)", "")
        .replace(" Server", ""),
      [a.name]: costA.totalMonthlyInr,
      [b.name]: b.estimate.costs[idx]?.totalMonthlyInr ?? 0,
    }));
  }, [a, b]);

  const trafficOverlay = useMemo(() => {
    if (!a || !b) return [];
    return a.estimate.elasticity.hourly.map((pt, i) => ({
      label: pt.label,
      [a.name]: pt.rps,
      [b.name]: b.estimate.elasticity.hourly[i]?.rps ?? 0,
    }));
  }, [a, b]);

  if (scenarios.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#12262E]">
          No saved scenarios yet
        </h1>
        <p className="mt-2 text-[#4E5D63]">
          Save at least two scenarios from the Estimator to compare them side by side.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-lg bg-[#12262E] px-5 py-2.5 text-sm font-semibold text-[#FFFDF9]"
        >
          Go to Estimator
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1320px] px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <section className="rounded-2xl border border-[#DDD4C4] bg-[#FFFDF9] p-6 sm:p-8">
        <p className="font-mono-num text-[11px] uppercase tracking-[0.12em] text-[#C44D2C]">
          Side-by-Side Architecture Audit
        </p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#12262E]">
          Compare Saved Scenarios
        </h1>
        <p className="mt-2 max-w-2xl text-[14.5px] text-[#4E5D63]">
          Inspect differences in recommended cloud service models, 24-hour demand curves, SLA breach frequency, and monthly ABES Cloud spend across any two scenarios saved in PostgreSQL.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-[#D4CBB8] bg-[#F6F2EA] p-4">
            <label className="font-mono-num text-[10.5px] uppercase tracking-[0.1em] text-[#1C4E78] font-semibold">
              Scenario A (Baseline)
            </label>
            <select
              value={idA}
              onChange={(e) => setIdA(e.target.value)}
              className="mt-2 w-full rounded-lg border border-[#C9BFAE] bg-[#FFFDF9] px-3 py-2.5 text-[14px] font-medium text-[#12262E] outline-none focus:border-[#1C4E78]"
            >
              {scenarios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.estimate.recommendation.serviceModel} · {s.estimate.recommendation.deploymentModel})
                </option>
              ))}
            </select>
            {a && (
              <Link
                href={`/scenario/${a.id}`}
                className="mt-2 inline-flex items-center gap-1 text-[12px] font-medium text-[#1C4E78] hover:underline"
              >
                Open {a.id} <ArrowUpRight className="h-3 w-3" />
              </Link>
            )}
          </div>

          <div className="rounded-xl border border-[#D4CBB8] bg-[#F6F2EA] p-4">
            <label className="font-mono-num text-[10.5px] uppercase tracking-[0.1em] text-[#C44D2C] font-semibold">
              Scenario B (Alternative)
            </label>
            <select
              value={idB}
              onChange={(e) => setIdB(e.target.value)}
              className="mt-2 w-full rounded-lg border border-[#C9BFAE] bg-[#FFFDF9] px-3 py-2.5 text-[14px] font-medium text-[#12262E] outline-none focus:border-[#C44D2C]"
            >
              {scenarios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.estimate.recommendation.serviceModel} · {s.estimate.recommendation.deploymentModel})
                </option>
              ))}
            </select>
            {b && (
              <Link
                href={`/scenario/${b.id}`}
                className="mt-2 inline-flex items-center gap-1 text-[12px] font-medium text-[#C44D2C] hover:underline"
              >
                Open {b.id} <ArrowUpRight className="h-3 w-3" />
              </Link>
            )}
          </div>
        </div>
      </section>

      {a && b && (
        <>
          {/* Head-to-head table */}
          <section className="rounded-2xl border border-[#DDD4C4] bg-[#FFFDF9] p-5 sm:p-6 overflow-x-auto">
            <h2 className="font-display text-2xl font-semibold text-[#12262E] mb-4">
              Architecture & KPI Comparison
            </h2>
            <table className="w-full min-w-[600px] border-collapse text-left text-[13.5px]">
              <thead>
                <tr className="border-y border-[#DDD4C4] bg-[#F6F2EA] font-mono-num text-[11px] uppercase tracking-[0.06em] text-[#4E5D63]">
                  <th className="py-2.5 px-3">Metric</th>
                  <th className="py-2.5 px-3 text-[#1C4E78]">{a.name}</th>
                  <th className="py-2.5 px-3 text-[#C44D2C]">{b.name}</th>
                  <th className="py-2.5 px-3 text-right">Delta (B − A)</th>
                </tr>
              </thead>
              <tbody>
                {[
                  {
                    label: "Recommended Architecture",
                    va: a.estimate.recommendation.headline,
                    vb: b.estimate.recommendation.headline,
                    delta: a.estimate.recommendation.headline === b.estimate.recommendation.headline ? "Match" : "Different",
                  },
                  {
                    label: "Lowest Monthly Option",
                    va: `${formatInr(a.estimate.recommendation.cheapestMonthlyInr)} (${a.estimate.recommendation.cheapestModelLabel})`,
                    vb: `${formatInr(b.estimate.recommendation.cheapestMonthlyInr)} (${b.estimate.recommendation.cheapestModelLabel})`,
                    delta: `${b.estimate.recommendation.cheapestMonthlyInr >= a.estimate.recommendation.cheapestMonthlyInr ? "+" : ""}${formatInr(b.estimate.recommendation.cheapestMonthlyInr - a.estimate.recommendation.cheapestMonthlyInr)}`,
                  },
                  {
                    label: "Users",
                    va: a.workload.users.toLocaleString("en-IN"),
                    vb: b.workload.users.toLocaleString("en-IN"),
                    delta: `${b.workload.users >= a.workload.users ? "+" : ""}${(b.workload.users - a.workload.users).toLocaleString("en-IN")}`,
                  },
                  {
                    label: "Peak Traffic / Burst Ratio",
                    va: `${a.estimate.elasticity.peakRps} req/s (${a.estimate.elasticity.burstRatio}×)`,
                    vb: `${b.estimate.elasticity.peakRps} req/s (${b.estimate.elasticity.burstRatio}×)`,
                    delta: `${b.estimate.elasticity.peakRps >= a.estimate.elasticity.peakRps ? "+" : ""}${Math.round(b.estimate.elasticity.peakRps - a.estimate.elasticity.peakRps)} req/s`,
                  },
                  {
                    label: "Over-Provisioning Waste Avoided",
                    va: `${a.estimate.elasticity.overProvisioningWastePct}%`,
                    vb: `${b.estimate.elasticity.overProvisioningWastePct}%`,
                    delta: `${(b.estimate.elasticity.overProvisioningWastePct - a.estimate.elasticity.overProvisioningWastePct).toFixed(1)} pts`,
                  },
                  {
                    label: "SLA Breach Hours (1-hr lag)",
                    va: `${a.estimate.elasticity.slaBreachCount} hrs`,
                    vb: `${b.estimate.elasticity.slaBreachCount} hrs`,
                    delta: `${b.estimate.elasticity.slaBreachCount >= a.estimate.elasticity.slaBreachCount ? "+" : ""}${b.estimate.elasticity.slaBreachCount - a.estimate.elasticity.slaBreachCount} hrs`,
                  },
                  {
                    label: "Optimal Mixed Plan",
                    va: `${a.estimate.mixedPlan.reservedCount}R + burst (${formatInr(a.estimate.mixedPlan.totalMonthlyInr)})`,
                    vb: `${b.estimate.mixedPlan.reservedCount}R + burst (${formatInr(b.estimate.mixedPlan.totalMonthlyInr)})`,
                    delta: `${b.estimate.mixedPlan.totalMonthlyInr >= a.estimate.mixedPlan.totalMonthlyInr ? "+" : ""}${formatInr(b.estimate.mixedPlan.totalMonthlyInr - a.estimate.mixedPlan.totalMonthlyInr)}`,
                  },
                  {
                    label: "Storage / Egress",
                    va: `${a.workload.storageGb} GB / ${a.workload.dataOutGb} GB`,
                    vb: `${b.workload.storageGb} GB / ${b.workload.dataOutGb} GB`,
                    delta: "—",
                  },
                  {
                    label: "OS Control / On-Campus",
                    va: `${a.workload.requiresOsControl ? "Yes" : "No"} / ${a.workload.mustStayOnCampus ? "Yes" : "No"}`,
                    vb: `${b.workload.requiresOsControl ? "Yes" : "No"} / ${b.workload.mustStayOnCampus ? "Yes" : "No"}`,
                    delta: "—",
                  },
                ].map((row) => (
                  <tr key={row.label} className="border-b border-[#ECE4D6]">
                    <td className="py-2.5 px-3 font-medium text-[#12262E]">{row.label}</td>
                    <td className="py-2.5 px-3 font-mono-num text-[#1C4E78]">{row.va}</td>
                    <td className="py-2.5 px-3 font-mono-num text-[#C44D2C]">{row.vb}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-[#12262E]">
                      {row.delta}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Overlaid Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-[#DDD4C4] bg-[#FFFDF9] p-5">
              <h3 className="font-display text-xl font-semibold text-[#12262E]">
                Monthly Cost by Model
              </h3>
              <div className="mt-4 h-[290px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={costDiffData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E3DACB" vertical={false} />
                    <XAxis dataKey="model" tick={{ fill: "#4E5D63", fontSize: 11 }} />
                    <YAxis
                      tickFormatter={(v) => formatInr(Number(v), true)}
                      tick={{ fill: "#4E5D63", fontSize: 11 }}
                      width={60}
                    />
                    <Tooltip
                      formatter={(value: number) => formatInr(value)}
                      contentStyle={{
                        backgroundColor: "#FFFDF9",
                        borderColor: "#CFC5B4",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                    <Bar dataKey={a.name} fill="#1C4E78" radius={[4, 4, 0, 0]} />
                    <Bar dataKey={b.name} fill="#C44D2C" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-2xl border border-[#DDD4C4] bg-[#FFFDF9] p-5">
              <h3 className="font-display text-xl font-semibold text-[#12262E]">
                24-Hour Traffic Curves (req/s)
              </h3>
              <div className="mt-4 h-[290px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trafficOverlay}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E3DACB" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: "#4E5D63", fontSize: 10.5 }} interval={2} />
                    <YAxis tick={{ fill: "#4E5D63", fontSize: 11 }} width={48} />
                    <Tooltip
                      formatter={(value: number) => `${value} req/s`}
                      contentStyle={{
                        backgroundColor: "#FFFDF9",
                        borderColor: "#CFC5B4",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                    <Line type="monotone" dataKey={a.name} stroke="#1C4E78" strokeWidth={2.5} dot={false} />
                    <Line type="monotone" dataKey={b.name} stroke="#C44D2C" strokeWidth={2.5} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

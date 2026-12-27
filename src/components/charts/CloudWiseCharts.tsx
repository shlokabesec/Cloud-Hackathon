"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ComposedChart,
  Area,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
} from "recharts";
import type {
  BreakEvenSummary,
  ElasticitySimulationResult,
  MixedPlanOptimization,
  ModelCostBreakdown,
} from "@/lib/types";
import { formatInr } from "@/lib/calculator";

const COLORS = {
  compute: "#12262E",
  storage: "#196752",
  transfer: "#B27A14",
  upkeep: "#5D4A68",
  onDemand: "#C44D2C",
  reserved: "#1C4E78",
  mixed: "#0E7490",
  paas: "#196752",
  saas: "#B27A14",
  onPremise: "#5D4A68",
  crimson: "#A82438",
  grid: "#E3DACB",
  ink: "#4E5D63",
};

function CostTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((sum, p) => sum + (Number(p.value) || 0), 0);
  return (
    <div className="rounded-lg border border-[#CFC5B4] bg-[#FFFDF9] p-3 shadow-md text-[12px]">
      <div className="font-semibold text-[#12262E] mb-1.5">{label}</div>
      {payload
        .filter((p) => Number(p.value) > 0)
        .map((p) => (
          <div key={p.name} className="flex items-center justify-between gap-4 py-0.5">
            <span className="flex items-center gap-1.5 text-[#4E5D63]">
              <span
                className="h-2 w-2 rounded-xs inline-block"
                style={{ background: p.color }}
              />
              {p.name}
            </span>
            <span className="font-mono-num font-medium text-[#12262E]">
              {formatInr(p.value)}
            </span>
          </div>
        ))}
      <div className="mt-1.5 pt-1.5 border-t border-[#E6DEC8] flex justify-between font-semibold text-[#12262E]">
        <span>Total / mo</span>
        <span className="font-mono-num">{formatInr(total)}</span>
      </div>
    </div>
  );
}

export function MonthlyCostChart({ costs }: { costs: ModelCostBreakdown[] }) {
  const data = costs.map((c) => ({
    name: c.label
      .replace(" App Platform", "")
      .replace(" Subscription", "")
      .replace(" (Optimal)", "")
      .replace(" Server", ""),
    Compute: c.computeInr,
    Storage: c.storageInr,
    Transfer: c.transferInr,
    Upkeep: c.upkeepInr,
  }));

  return (
    <div className="h-[290px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: 4, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: COLORS.ink, fontSize: 11.5 }}
            axisLine={{ stroke: COLORS.grid }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(v) => formatInr(Number(v), true)}
            tick={{ fill: COLORS.ink, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={62}
          />
          <Tooltip content={<CostTooltip />} cursor={{ fill: "#EDE6D8", opacity: 0.45 }} />
          <Legend
            iconType="square"
            wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
          />
          <Bar dataKey="Compute" stackId="a" fill={COLORS.compute} radius={[0, 0, 0, 0]} />
          <Bar dataKey="Storage" stackId="a" fill={COLORS.storage} />
          <Bar dataKey="Transfer" stackId="a" fill={COLORS.transfer} />
          <Bar dataKey="Upkeep" stackId="a" fill={COLORS.upkeep} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ElasticityChart({ sim }: { sim: ElasticitySimulationResult }) {
  const breachPoints = sim.hourly.filter((h) => h.isSlaBreach);

  return (
    <div className="h-[310px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={sim.hourly} margin={{ top: 14, right: 18, left: 0, bottom: 6 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: COLORS.ink, fontSize: 10.5 }}
            interval={2}
            axisLine={{ stroke: COLORS.grid }}
            tickLine={false}
          />
          <YAxis
            yAxisId="inst"
            allowDecimals={false}
            tick={{ fill: COLORS.ink, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={34}
            label={{
              value: "Instances",
              angle: -90,
              position: "insideLeft",
              fill: COLORS.ink,
              fontSize: 11,
              offset: 10,
            }}
          />
          <YAxis
            yAxisId="rps"
            orientation="right"
            tick={{ fill: "#8C8272", fontSize: 10.5 }}
            axisLine={false}
            tickLine={false}
            width={44}
            tickFormatter={(v) => `${v}`}
            label={{
              value: "req/s",
              angle: 90,
              position: "insideRight",
              fill: "#8C8272",
              fontSize: 10.5,
              offset: 10,
            }}
          />
          <Tooltip
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              const point = payload[0]?.payload as ElasticitySimulationResult["hourly"][number];
              return (
                <div className="rounded-lg border border-[#CFC5B4] bg-[#FFFDF9] p-3 shadow-md text-[12px] min-w-[200px]">
                  <div className="flex items-center justify-between font-semibold text-[#12262E] mb-1.5">
                    <span>Hour {label}</span>
                    {point.isSlaBreach ? (
                      <span className="rounded bg-[#FBE9EC] px-1.5 py-0.5 text-[10px] font-mono-num text-[#A82438]">
                        SLA BREACH
                      </span>
                    ) : (
                      <span className="rounded bg-[#E5F2EE] px-1.5 py-0.5 text-[10px] font-mono-num text-[#196752]">
                        OK
                      </span>
                    )}
                  </div>
                  <div className="space-y-1 text-[#4E5D63]">
                    <div className="flex justify-between">
                      <span>Incoming traffic</span>
                      <span className="font-mono-num font-medium text-[#12262E]">{point.rps} req/s</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Needed (at 70%)</span>
                      <span className="font-mono-num font-medium text-[#196752]">{point.neededInstances}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Running (1-hr delay)</span>
                      <span className="font-mono-num font-medium text-[#C44D2C]">{point.runningInstances}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Fixed peak</span>
                      <span className="font-mono-num text-[#5D4A68]">{point.fixedPeakInstances}</span>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-[#E6DEC8]">
                      <span>Utilisation</span>
                      <span className={`font-mono-num font-semibold ${point.isSlaBreach ? "text-[#A82438]" : "text-[#12262E]"}`}>
                        {point.utilisationPct}%
                      </span>
                    </div>
                    {point.isSlaBreach && (
                      <div className="text-[11px] text-[#A82438]">
                        Deficit: {point.breachDeficitRps} req/s over 70% cap
                      </div>
                    )}
                  </div>
                </div>
              );
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
          <Area
            yAxisId="rps"
            type="monotone"
            dataKey="rps"
            name="Traffic (req/s)"
            fill="#EDE6D8"
            stroke="#B3A793"
            strokeWidth={1.5}
            fillOpacity={0.65}
          />
          <Line
            yAxisId="inst"
            type="stepAfter"
            dataKey="fixedPeakInstances"
            name="Fixed Peak"
            stroke={COLORS.onPremise}
            strokeDasharray="6 4"
            strokeWidth={2}
            dot={false}
          />
          <Line
            yAxisId="inst"
            type="stepAfter"
            dataKey="neededInstances"
            name="Target Needed"
            stroke={COLORS.paas}
            strokeWidth={2.2}
            dot={false}
          />
          <Line
            yAxisId="inst"
            type="stepAfter"
            dataKey="runningInstances"
            name="Active (1-hr delay)"
            stroke={COLORS.onDemand}
            strokeWidth={2.2}
            dot={false}
          />
          {breachPoints.map((bp) => (
            <ReferenceDot
              key={bp.hour}
              yAxisId="inst"
              x={bp.label}
              y={bp.runningInstances}
              r={5.5}
              fill={COLORS.crimson}
              stroke="#FFFDF9"
              strokeWidth={1.8}
            />
          ))}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MixedPlanChart({ mixed }: { mixed: MixedPlanOptimization }) {
  return (
    <div className="h-[250px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={mixed.curve} margin={{ top: 10, right: 12, left: 0, bottom: 6 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} vertical={false} />
          <XAxis
            dataKey="reservedCount"
            tick={{ fill: COLORS.ink, fontSize: 11 }}
            axisLine={{ stroke: COLORS.grid }}
            tickLine={false}
            label={{
              value: "Reserved Base Instances",
              position: "insideBottom",
              offset: -4,
              fill: COLORS.ink,
              fontSize: 11,
            }}
          />
          <YAxis
            tickFormatter={(v) => formatInr(Number(v), true)}
            tick={{ fill: COLORS.ink, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={58}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const pt = payload[0]?.payload as MixedPlanOptimization["curve"][number];
              const isOpt = pt.reservedCount === mixed.reservedCount;
              return (
                <div className="rounded-lg border border-[#CFC5B4] bg-[#FFFDF9] p-3 shadow-md text-[12px]">
                  <div className="font-semibold text-[#12262E] mb-1">
                    {pt.reservedCount} Reserved + Burst{" "}
                    {isOpt && (
                      <span className="ml-1 rounded bg-[#E5F2EE] px-1.5 py-0.5 text-[10px] font-mono-num text-[#196752]">
                        OPTIMAL
                      </span>
                    )}
                  </div>
                  <div className="flex justify-between gap-4 text-[#4E5D63]">
                    <span>Reserved compute</span>
                    <span className="font-mono-num">{formatInr(pt.reservedComputeInr)}</span>
                  </div>
                  <div className="flex justify-between gap-4 text-[#4E5D63]">
                    <span>On-demand burst</span>
                    <span className="font-mono-num">{formatInr(pt.onDemandBurstComputeInr)}</span>
                  </div>
                  <div className="mt-1 pt-1 border-t border-[#E6DEC8] flex justify-between font-semibold text-[#12262E]">
                    <span>Total / mo</span>
                    <span className="font-mono-num">{formatInr(pt.totalMonthlyInr)}</span>
                  </div>
                </div>
              );
            }}
          />
          <Legend wrapperStyle={{ fontSize: "11.5px", paddingTop: "10px" }} />
          <Bar
            dataKey="reservedComputeInr"
            name="Reserved Base"
            stackId="m"
            fill={COLORS.reserved}
          />
          <Bar
            dataKey="onDemandBurstComputeInr"
            name="On-Demand Burst"
            stackId="m"
            fill={COLORS.onDemand}
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BreakEvenChart({ breakEven }: { breakEven: BreakEvenSummary }) {
  const sampleSeries = breakEven.series.filter((pt) => pt.month === 1 || pt.month % 3 === 0 || pt.month === breakEven.series.length);

  return (
    <div className="h-[250px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={sampleSeries} margin={{ top: 10, right: 14, left: 0, bottom: 6 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={COLORS.grid} vertical={false} />
          <XAxis
            dataKey="month"
            tick={{ fill: COLORS.ink, fontSize: 11 }}
            tickFormatter={(m) => `M${m}`}
            axisLine={{ stroke: COLORS.grid }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(v) => formatInr(Number(v), true)}
            tick={{ fill: COLORS.ink, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={62}
          />
          <Tooltip
            formatter={(value: number, name: string) => [formatInr(value), name]}
            labelFormatter={(m) => `Cumulative Month ${m}`}
            contentStyle={{
              backgroundColor: "#FFFDF9",
              borderColor: "#CFC5B4",
              borderRadius: "8px",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "11.5px", paddingTop: "8px" }} />
          {breakEven.crossoverMonths.vsOnDemand && (
            <ReferenceLine
              x={
                sampleSeries.reduce((prev, curr) =>
                  Math.abs(curr.month - breakEven.crossoverMonths.vsOnDemand!) <
                  Math.abs(prev.month - breakEven.crossoverMonths.vsOnDemand!)
                    ? curr
                    : prev
                ).month
              }
              stroke="#5D4A68"
              strokeDasharray="4 4"
            />
          )}
          <Line
            type="monotone"
            dataKey="onPremise"
            name="On-Premise"
            stroke={COLORS.onPremise}
            strokeWidth={2.5}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="iaasOnDemand"
            name="IaaS On-Demand"
            stroke={COLORS.onDemand}
            strokeWidth={2}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="iaasMixed"
            name="IaaS Mixed"
            stroke={COLORS.reserved}
            strokeWidth={2}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="paas"
            name="PaaS"
            stroke={COLORS.paas}
            strokeWidth={2}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="saas"
            name="SaaS"
            stroke={COLORS.saas}
            strokeWidth={1.8}
            strokeDasharray="5 4"
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

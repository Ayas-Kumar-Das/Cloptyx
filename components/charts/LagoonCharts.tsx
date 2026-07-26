"use client";

import { BarChart } from "@/components/charts/bar-chart";
import { Bar } from "@/components/charts/bar";
import { Grid } from "@/components/charts/grid";
import { LineChart } from "@/components/charts/line-chart";
import { Line } from "@/components/charts/line";
import { RingChart } from "@/components/charts/ring-chart";
import { Ring } from "@/components/charts/ring";
import { RingCenter } from "@/components/charts/ring-center";
import type { ChartDatum } from "@/lib/graph/types";

const lagoon = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

function safeData(data: ChartDatum[]) {
  return data
    .filter((item) => item.name.trim() && Number.isFinite(item.value) && item.value >= 0)
    .map((item) => ({ name: item.name, value: item.value }));
}

export function LagoonLineChart({ data }: { data: ChartDatum[] }) {
  const values = safeData(data).map((item, index) => ({
    date: new Date(2024, 0, index + 1),
    value: item.value,
    label: item.name,
  }));
  return (
    <LineChart data={values} aspectRatio="2.2 / 1" margin={{ top: 22, right: 18, bottom: 22, left: 24 }}>
      <Grid stroke="var(--chart-grid)" strokeDasharray="3 7" />
      <Line dataKey="value" stroke="var(--chart-1)" strokeWidth={2.5} showMarkers markers={{ radius: 3 }} />
    </LineChart>
  );
}

export function LagoonBarChart({ data }: { data: ChartDatum[] }) {
  const values = safeData(data);
  return (
    <BarChart data={values} aspectRatio="2.2 / 1" margin={{ top: 22, right: 18, bottom: 22, left: 24 }}>
      <Grid stroke="var(--chart-grid)" strokeDasharray="3 7" />
      <Bar dataKey="value" fill="var(--chart-2)" stroke="var(--chart-2)" lineCap={5} />
    </BarChart>
  );
}

export function LagoonRingChart({
  data,
  label = "Records",
}: {
  data: ChartDatum[];
  label?: string;
}) {
  const values = safeData(data).slice(0, 5);
  const maximum = Math.max(1, ...values.map((item) => item.value));
  const ringData = values.map((item, index) => ({
    label: item.name,
    value: item.value,
    maxValue: maximum,
    color: lagoon[index % lagoon.length],
  }));
  return (
    <RingChart data={ringData} className="h-full w-full" strokeWidth={13} ringGap={6} baseInnerRadius={52}>
      {ringData.map((item, index) => (
        <Ring key={item.label} index={index} color={item.color} lineCap="round" />
      ))}
      <RingCenter defaultLabel={label} valueClassName="text-[var(--text-strong)]" labelClassName="text-[var(--text-muted)]" />
    </RingChart>
  );
}

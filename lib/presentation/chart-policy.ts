import type { ChartDatum } from "@/lib/graph/types";

export type ChartDecision =
  | { render: true; data: ChartDatum[] }
  | { render: false; reason: "insufficient" | "not-chronological" | "no-change" };

function normalized(data: ChartDatum[], limit = 10) {
  return data
    .filter((item) => item.name.trim() && Number.isFinite(item.value) && item.value >= 0)
    .slice(0, limit);
}

export function decideComparison(data: ChartDatum[]): ChartDecision {
  const values = normalized(data).filter((item) => item.value > 0);
  const total = values.reduce((sum, item) => sum + item.value, 0);
  return values.length >= 2 && total >= 3
    ? { render: true, data: values }
    : { render: false, reason: "insufficient" };
}

export function decideDistribution(data: ChartDatum[]): ChartDecision {
  const values = normalized(data, 6).filter((item) => item.value > 0);
  const total = values.reduce((sum, item) => sum + item.value, 0);
  return values.length >= 2 && total >= 3
    ? { render: true, data: values }
    : { render: false, reason: "insufficient" };
}

export function decideTimeSeries(data: ChartDatum[]): ChartDecision {
  const values = normalized(data, 30);
  const timestamps = values.map((item) => Date.parse(item.name));
  if (values.length < 3 || timestamps.some((value) => Number.isNaN(value)) || new Set(timestamps).size !== values.length) {
    return { render: false, reason: "not-chronological" };
  }
  if (new Set(values.map((item) => item.value)).size < 2) return { render: false, reason: "no-change" };
  return { render: true, data: [...values].sort((a, b) => Date.parse(a.name) - Date.parse(b.name)) };
}

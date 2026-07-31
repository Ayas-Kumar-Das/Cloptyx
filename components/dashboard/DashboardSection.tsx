"use client";

import { ArrowClockwise, CaretRight } from "@phosphor-icons/react/ssr";
import { useSession } from "next-auth/react";
import { useEffect, useMemo, useState } from "react";
import { SectionContent } from "./SectionContent";
import type { ChartDatum, DashboardSectionModel } from "@/lib/graph/types";
import { navigationItems } from "@/lib/navigation";
import { LoadingScreen } from "@/components/states/LoadingScreen";
import { DashboardMotion } from "@/components/motion/DashboardMotion";

const clientCache = new Map<string, DashboardSectionModel>();
const DASHBOARD_MODEL_VERSION = "2026-08-01.2";

function sanitizeModel(model: DashboardSectionModel): DashboardSectionModel {
  const cleanData = (data: ChartDatum[]): ChartDatum[] => Array.isArray(data) ? data.filter((item) => item && typeof item.name === "string" && typeof item.value === "number" && Number.isFinite(item.value) && item.value >= 0) : [];
  return {
    ...model,
    metrics: Array.isArray(model.metrics) ? model.metrics.map((item) => ({ ...item, value: typeof item.value === "number" && !Number.isFinite(item.value) ? null : item.value ?? null })) : [],
    rows: Array.isArray(model.rows) ? model.rows : [],
    charts: {
      donut: model.charts?.donut ? { ...model.charts.donut, data: cleanData(model.charts.donut.data) } : undefined,
      bar: model.charts?.bar ? { ...model.charts.bar, data: cleanData(model.charts.bar.data) } : undefined,
      line: model.charts?.line ? { ...model.charts.line, data: cleanData(model.charts.line.data) } : undefined,
    },
  };
}

export function DashboardSection({ section }: { section: string }) {
  const { data: session } = useSession();
  const cacheKey = `${DASHBOARD_MODEL_VERSION}:${session?.tenantId ?? "unknown"}:${section}`;
  const [model, setModel] = useState<DashboardSectionModel | null>(() => clientCache.get(cacheKey) ?? null);
  const [loading, setLoading] = useState(!model);
  const [clientCached, setClientCached] = useState(Boolean(model));
  const [requestId, setRequestId] = useState(0);
  const navigationItem = navigationItems.find((item) => item.slug === section);

  useEffect(() => {
    const cached = clientCache.get(cacheKey);
    if (cached && requestId === 0) { setModel(cached); setClientCached(true); setLoading(false); return; }
    const controller = new AbortController();
    setLoading(true);
    const params = new URLSearchParams({ model: DASHBOARD_MODEL_VERSION });
    if (requestId) params.set("refresh", String(requestId));
    fetch(`/api/dashboard/${section}?${params}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const payload = (await response.json()) as { data?: DashboardSectionModel; error?: string | { message?: string; state?: DashboardSectionModel["state"] } };
        if (!payload.data) {
          const message = typeof payload.error === "string" ? payload.error : payload.error?.message ?? `Dashboard request failed (${response.status})`;
          const state = typeof payload.error === "object" && payload.error?.state
            ? payload.error.state
            : response.status === 401
              ? "unauthenticated"
              : response.status === 403
                ? "permission"
                : "error";
          setModel({ section, title: "Data unavailable", description: "Live Microsoft Graph data", source: "Microsoft Graph", state, message, fetchedAt: new Date().toISOString(), metrics: [], rows: [], charts: {} });
          return;
        }
        const safeModel = sanitizeModel(payload.data);
        clientCache.set(cacheKey, safeModel);
        setModel(safeModel);
        setClientCached(false);
      })
      .catch((error: unknown) => { if (!(error instanceof DOMException && error.name === "AbortError")) setModel({ section, title: "Data unavailable", description: "Live Microsoft Graph data", source: "Microsoft Graph", state: "error", message: error instanceof Error ? error.message : "The request failed.", fetchedAt: new Date().toISOString(), metrics: [], rows: [], charts: {} }); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [cacheKey, requestId, section]);

  const completeness = useMemo(() => {
    if (!model?.metrics.length) return null;
    return Math.round((model.metrics.filter((item) => item.value !== null).length / model.metrics.length) * 100);
  }, [model]);
  if (loading && !model) return <LoadingScreen />;
  if (!model) return null;
  const refreshed = new Date(model.fetchedAt);
  const validRefresh = !Number.isNaN(refreshed.getTime());
  const freshness = clientCached || (validRefresh && Date.now() - refreshed.getTime() > 5_000) ? "Cached" : "Live";
  return <DashboardMotion motionKey={`${section}-${model.fetchedAt}`}><div className="content-enter mx-auto w-full max-w-[1720px] space-y-5 p-4 md:p-6 lg:p-7">
    <header data-motion-heading className="dashboard-heading relative overflow-hidden border border-[var(--border)] p-5 sm:p-6"><div className="pointer-events-none absolute inset-y-0 right-0 w-2/5 bg-[var(--heading-visual)]" /><nav aria-label="Breadcrumb" className="relative flex items-center gap-2 text-[11px] font-semibold text-[var(--text-muted)]"><span>{(navigationItem?.category ?? "Dashboard").toUpperCase()}</span><CaretRight className="size-3" weight="bold" /><span className="text-[var(--accent-text)]">{(navigationItem?.label ?? model.title).toUpperCase()}</span></nav><div className="relative mt-4 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between"><div className="min-w-0"><h1 className="text-[clamp(1.85rem,2.6vw,2.7rem)] font-semibold leading-[1.05] text-[var(--text-strong)]">{model.title}</h1><p className="mt-3 max-w-4xl text-[15px] leading-6 text-[var(--text-muted)]">{model.description}</p><div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-[var(--text-muted)]"><span className="font-semibold text-[var(--text)]">{model.source.toUpperCase()}</span><span>{validRefresh ? `UPDATED ${refreshed.toLocaleString()}` : "REFRESH TIME UNAVAILABLE"}</span><span className={`flex items-center gap-1.5 font-semibold ${freshness === "Live" ? "text-[var(--success)]" : "text-[var(--accent-text)]"}`}><span className="size-1.5 rounded-full bg-current" />{model.source === "Cloptyx" ? "PLATFORM INFORMATION" : freshness.toUpperCase()}</span>{completeness !== null && <span>DATA {completeness}%</span>}<span>TENANT {session?.tenantId ? `${session.tenantId.slice(0, 8)}...` : "UNAVAILABLE"}</span></div></div><button onClick={() => setRequestId(Date.now())} disabled={loading || model.source === "Cloptyx"} className="dashboard-control flex h-10 shrink-0 items-center gap-2 border border-[var(--border)] bg-[var(--surface-muted)] px-4 text-[14px] font-medium text-[var(--text)] disabled:opacity-40"><ArrowClockwise className={`size-[18px] text-[var(--accent-text)] ${loading ? "animate-spin" : ""}`} weight="bold" />Refresh</button></div></header>
    <SectionContent model={model} />
  </div></DashboardMotion>;
}

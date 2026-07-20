"use client";

import { ChevronRight, RefreshCw } from "lucide-react";
import { useSession } from "next-auth/react";
import { useEffect, useMemo, useState } from "react";
import { SectionContent } from "./SectionContent";
import type { ChartDatum, DashboardSectionModel } from "@/lib/graph/types";
import { navigationItems } from "@/lib/navigation";
import { LoadingScreen } from "@/components/states/LoadingScreen";

const clientCache = new Map<string, DashboardSectionModel>();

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
  const cacheKey = `${session?.tenantId ?? "unknown"}:${section}`;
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
    fetch(`/api/dashboard/${section}${requestId ? `?refresh=${requestId}` : ""}`, { cache: "no-store", signal: controller.signal })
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
  return <div className="content-enter mx-auto w-full max-w-[1600px] space-y-7 p-4 md:p-7 lg:p-8">
    <header><nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-slate-500"><span>{navigationItem?.category ?? "Dashboard"}</span><ChevronRight className="size-3" /><span className="text-slate-700 dark:text-slate-300">{navigationItem?.label ?? model.title}</span></nav><div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between"><div><h1 className="text-2xl font-semibold text-slate-950 dark:text-white md:text-[28px]">{model.title}</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-300">{model.description}</p><div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500"><span className="font-medium text-slate-700 dark:text-slate-300">{model.source}</span><span>{validRefresh ? `Updated ${refreshed.toLocaleString()}` : "Refresh time unavailable"}</span><span className={`flex items-center gap-1.5 font-medium ${freshness === "Live" ? "text-emerald-700 dark:text-emerald-300" : "text-blue-700 dark:text-blue-300"}`}><span className="size-1.5 rounded-full bg-current" />{model.source === "Cloptyx" ? "Platform information" : freshness}</span>{completeness !== null && <span>Data completeness {completeness}%</span>}<span title={session?.tenantId ?? "Tenant unavailable"}>Tenant {session?.tenantId ? `${session.tenantId.slice(0, 8)}...` : "unavailable"}</span></div></div><button onClick={() => setRequestId(Date.now())} disabled={loading || model.source === "Cloptyx"} className="flex h-10 shrink-0 items-center gap-2 rounded-md bg-[var(--surface)] px-3.5 text-sm font-medium text-slate-700 shadow-sm transition hover:shadow-md disabled:opacity-40 dark:text-slate-200"><RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />Refresh</button></div></header>
    <SectionContent model={model} />
  </div>;
}

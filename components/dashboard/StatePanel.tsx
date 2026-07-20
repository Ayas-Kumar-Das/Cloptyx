import { CircleNotch, ClockCountdown, Database, Key, Prohibit, WarningCircle } from "@phosphor-icons/react/ssr";
import type { DataState } from "@/lib/graph/types";

export function StatePanel({ state, message }: { state: DataState | "loading"; message?: string }) {
  const Icon = state === "loading" ? CircleNotch : state === "permission" ? Key : state === "empty" ? Database : state === "planned" ? ClockCountdown : state === "license" ? Prohibit : WarningCircle;
  const title = state === "loading" ? "Loading live tenant data" : state === "permission" ? "Permission required" : state === "license" ? "License or resource required" : state === "planned" ? "Coming soon" : state === "empty" ? "No data returned" : state === "throttled" ? "Microsoft Graph is busy" : state === "unauthenticated" ? "Sign in required" : "Data unavailable";
  return <div className="surface-panel grid min-h-56 place-items-center p-8 text-center">
    <div><div className="mx-auto grid size-12 place-items-center rounded-md border border-[var(--border)] bg-[var(--surface-muted)]"><Icon className={`size-5 text-[var(--accent)] ${state === "loading" ? "animate-spin" : ""}`} weight="duotone" /></div><p className="mt-5 font-mono text-[10px] font-semibold text-[var(--text-muted)]">MICROSOFT GRAPH STATUS</p><h2 className="mt-2 text-base font-semibold text-[var(--text-strong)]">{title}</h2><p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-[var(--text-muted)]">{message ?? "Cloptyx is waiting for Microsoft Graph."}</p></div>
  </div>;
}

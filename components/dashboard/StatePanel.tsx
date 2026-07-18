import { AlertCircle, Ban, Clock3, Database, KeyRound, LoaderCircle } from "lucide-react";
import type { DataState } from "@/lib/graph/types";

export function StatePanel({ state, message }: { state: DataState | "loading"; message?: string }) {
  const Icon = state === "loading" ? LoaderCircle : state === "permission" ? KeyRound : state === "empty" ? Database : state === "planned" ? Clock3 : state === "license" ? Ban : AlertCircle;
  const title = state === "loading" ? "Loading live tenant data" : state === "permission" ? "Permission required" : state === "license" ? "License or resource required" : state === "planned" ? "Coming soon" : state === "empty" ? "No data returned" : state === "throttled" ? "Microsoft Graph is busy" : state === "unauthenticated" ? "Sign in required" : "Data unavailable";
  return <div className="surface-panel grid min-h-56 place-items-center p-8 text-center">
    <div><div className="mx-auto grid size-12 place-items-center rounded-full bg-slate-100 dark:bg-slate-800"><Icon className={`size-5 text-slate-500 dark:text-slate-400 ${state === "loading" ? "animate-spin" : ""}`} /></div><h2 className="mt-4 text-base font-semibold text-slate-950 dark:text-white">{title}</h2><p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-500 dark:text-slate-400">{message ?? "Cloptyx is waiting for Microsoft Graph."}</p></div>
  </div>;
}

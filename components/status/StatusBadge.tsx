"use client";

import { CheckCircle, Clock, Info, MinusCircle, WarningCircle, XCircle } from "@phosphor-icons/react/ssr";
import { titleCaseStatus } from "@/lib/presentation/data";

export function StatusBadge({ value }: { value: string }) {
  const label = titleCaseStatus(value || "Unknown");
  const key = label.toLowerCase();
  let classes = "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200";
  let Icon = Info;
  if (/completed|implemented|successful|active|enabled|compliant|verified|live|available|current/.test(key)) { classes = "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200"; Icon = CheckCircle; }
  else if (/partial|pending|warning|review|expiring|no recent activity/.test(key)) { classes = "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-200"; Icon = Clock; }
  else if (/not implemented|critical|expired|failed|noncompliant|deleted|unverified/.test(key)) { classes = "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-200"; Icon = XCircle; }
  else if (/risk accepted/.test(key)) { classes = "bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-200"; Icon = CheckCircle; }
  else if (/third.party managed/.test(key)) { classes = "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-200"; Icon = Info; }
  else if (/deprecated/.test(key)) { classes = "bg-orange-50 text-orange-700 dark:bg-orange-950/60 dark:text-orange-200"; Icon = WarningCircle; }
  else if (/ignored|inactive|disabled/.test(key)) { classes = "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-200"; Icon = MinusCircle; }
  return <span title={label} aria-label={`Status: ${label}`} className={`inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${classes}`}><Icon className="size-3.5 shrink-0" weight="fill" /><span className="whitespace-nowrap">{label}</span></span>;
}

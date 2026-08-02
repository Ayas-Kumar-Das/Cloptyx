"use client";

import { CheckCircle, Info, MinusCircle, ShieldCheck, WarningCircle, XCircle } from "@phosphor-icons/react/ssr";
import { statusTone, titleCaseStatus } from "@/lib/presentation/data";

export function StatusBadge({ value }: { value: string }) {
  const label = titleCaseStatus(value || "Unknown");
  const tone = statusTone(label);
  const styles = {
    success: { classes: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200", Icon: CheckCircle },
    danger: { classes: "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-200", Icon: XCircle },
    warning: { classes: "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200", Icon: WarningCircle },
    info: { classes: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-200", Icon: Info },
    neutral: { classes: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200", Icon: MinusCircle },
    special: { classes: "bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-200", Icon: ShieldCheck },
  } as const;
  const { classes, Icon } = styles[tone];
  return <span title={label} aria-label={`Status: ${label}`} className={`inline-flex min-w-0 max-w-[180px] items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${classes}`}><Icon className="size-3.5 shrink-0" weight="fill" /><span className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap">{label}</span></span>;
}

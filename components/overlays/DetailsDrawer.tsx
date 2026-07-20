"use client";

import { X } from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";

export function DetailsDrawer({ open, title, eyebrow = "Details", close, children }: { open: boolean; title: string; eyebrow?: string; close: () => void; children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const drawerRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    previousFocus.current = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") { event.preventDefault(); close(); return; }
      if (event.key !== "Tab" || !drawerRef.current) return;
      const focusable = [...drawerRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKey);
      previousFocus.current?.focus();
    };
  }, [close, open]);

  if (!mounted || !open) return null;
  return createPortal(<div className="fixed inset-0 z-[100] flex justify-end" role="dialog" aria-modal="true" aria-labelledby="details-drawer-title"><button type="button" aria-label="Close details" onClick={close} className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]" /><aside ref={drawerRef} className="relative flex h-[100dvh] w-full max-w-[620px] flex-col overflow-hidden bg-[var(--surface-raised)] shadow-2xl"><header className="sticky top-0 z-10 flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 bg-[var(--surface-raised)] px-5 py-5 dark:border-slate-700 sm:px-6"><div className="min-w-0"><p className="text-xs font-semibold uppercase text-blue-700 dark:text-blue-300">{eyebrow}</p><h2 id="details-drawer-title" className="mt-2 break-words text-xl font-semibold">{title}</h2></div><button ref={closeRef} type="button" aria-label="Close details" onClick={close} className="grid size-9 shrink-0 place-items-center rounded-md bg-slate-100 transition hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:bg-slate-800 dark:hover:bg-slate-700"><X className="size-4" /></button></header><div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-6">{children || <p className="text-sm text-slate-500">Details are unavailable.</p>}</div></aside></div>, document.body);
}

"use client";

import { X } from "@phosphor-icons/react/ssr";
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
  return createPortal(<div className="fixed inset-0 z-[100] flex justify-end" role="dialog" aria-modal="true" aria-labelledby="details-drawer-title"><button type="button" aria-label="Close details" onClick={close} className="absolute inset-0 bg-[#03101d]/60 backdrop-blur-[3px]" /><aside ref={drawerRef} className="relative flex h-[100dvh] w-full max-w-[620px] flex-col overflow-hidden border-l border-[var(--border)] bg-[var(--surface-raised)] shadow-2xl"><div className="h-1 shrink-0 bg-[var(--accent)]" /><header className="sticky top-0 z-10 flex shrink-0 items-start justify-between gap-4 border-b border-[var(--border)] bg-[var(--surface-raised)]/95 px-5 py-5 backdrop-blur-xl sm:px-6"><div className="min-w-0"><p className="font-mono text-[11px] font-semibold text-[var(--accent)]">{eyebrow.toUpperCase()}</p><h2 id="details-drawer-title" className="mt-2 break-words text-xl font-semibold text-[var(--text-strong)]">{title}</h2></div><button ref={closeRef} type="button" aria-label="Close details" onClick={close} className="grid size-9 shrink-0 place-items-center rounded-md bg-[var(--surface-muted)] text-[var(--text-muted)] transition hover:bg-[var(--surface-strong)] hover:text-[var(--text-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"><X className="size-4" weight="bold" /></button></header><div className="app-scrollbar min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-6">{children || <p className="text-sm text-[var(--text-muted)]">Details are unavailable.</p>}</div></aside></div>, document.body);
}

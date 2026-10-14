"use client";

import { FilePdf, CircleNotch } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import type { DashboardSectionModel } from "@/lib/graph/types";

export function PdfExportButton({ model }: { model: DashboardSectionModel }) {
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  async function exportPdf() {
    if (exporting) return;
    setExporting(true); setError("");
    try {
      const { createDashboardPdf } = await import("@/lib/reports/pdf");
      const loadFont = async (path: string) => {
        const response = await fetch(path);
        if (!response.ok) throw new Error("Report font unavailable");
        const bytes = new Uint8Array(await response.arrayBuffer());
        let binary = "";
        for (let start = 0; start < bytes.length; start += 8192) binary += String.fromCharCode(...bytes.subarray(start, start + 8192));
        return btoa(binary);
      };
      const [tenant, regular, bold] = await Promise.all([
        fetch("/api/organization", { cache: "no-store" }).then((response) => response.ok ? response.json() : null).catch(() => null),
        loadFont("/fonts/lato-regular.ttf"), loadFont("/fonts/lato-bold.ttf"),
      ]);
      createDashboardPdf(model, tenant?.data?.name, { regular, bold }).save(`cloptyx-${model.section}.pdf`);
    } catch {
      setError("PDF export failed. Please try again.");
    } finally { setExporting(false); }
  }
  return <div className="flex flex-col items-start gap-1"><button type="button" onClick={exportPdf} disabled={exporting} className="dashboard-control inline-flex h-10 items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm font-semibold text-[var(--text)] hover:bg-[var(--surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:opacity-50">{exporting ? <CircleNotch className="size-4 animate-spin" weight="duotone" /> : <FilePdf className="size-4 text-[var(--accent-text)]" weight="duotone" />}{exporting ? "Exporting PDF..." : "Export PDF"}</button>{error && <p role="alert" className="text-xs text-red-600 dark:text-red-300">{error}</p>}</div>;
}

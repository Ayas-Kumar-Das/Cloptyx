"use client";

import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Columns3, Download, PanelRightOpen, Search, X } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { DashboardRow } from "@/lib/graph/types";

type SortKey = "primary" | "status" | "timestamp";
type ColumnKey = "details" | "category" | "date" | "status";
type DrawerTab = "overview" | "details" | "raw" | "reference";

function validDate(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function csvValue(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

function statusClass(status: string) {
  const value = status.toLowerCase();
  if (/critical|expired|failed|noncompliant|disabled|unverified/.test(value)) return "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-200";
  if (/warning|review|expiring|unknown|other/.test(value)) return "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-200";
  if (/active|enabled|compliant|verified|live|available|current/.test(value)) return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200";
  return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200";
}

function StatusChip({ value }: { value: string }) {
  return <span className={`inline-flex max-w-full rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClass(value)}`}><span className="truncate" title={value}>{value}</span></span>;
}

export function DataTable({ rows }: { rows: DashboardRow[] }) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [sort, setSort] = useState<{ key: SortKey; direction: "asc" | "desc" }>({ key: "timestamp", direction: "desc" });
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState<ColumnKey[]>(["details", "category", "date", "status"]);
  const [selected, setSelected] = useState<DashboardRow | null>(null);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>("overview");
  const drawerRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const statuses = useMemo(() => [...new Set(rows.map((row) => row.status).filter(Boolean))].sort(), [rows]);
  const filtered = useMemo(() => rows.filter((row) => {
    const matchesQuery = `${row.primary} ${row.secondary} ${row.category ?? ""} ${row.correlationId ?? ""}`.toLowerCase().includes(deferredQuery.trim().toLowerCase());
    return matchesQuery && (status === "all" || row.status === status);
  }).sort((a, b) => {
    const aValue = sort.key === "timestamp" ? validDate(a.timestamp)?.getTime() ?? 0 : a[sort.key].toLowerCase();
    const bValue = sort.key === "timestamp" ? validDate(b.timestamp)?.getTime() ?? 0 : b[sort.key].toLowerCase();
    const result = aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
    return sort.direction === "asc" ? result : -result;
  }), [deferredQuery, rows, sort, status]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => setPage(1), [deferredQuery, status, rows, pageSize]);
  useEffect(() => {
    if (!selected || !drawerRef.current) return;
    const drawer = drawerRef.current;
    const focusable = [...drawer.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')];
    focusable[0]?.focus();
    function handleKeys(event: KeyboardEvent) {
      if (event.key === "Escape") setSelected(null);
      if (event.key !== "Tab" || !focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    drawer.addEventListener("keydown", handleKeys);
    return () => { drawer.removeEventListener("keydown", handleKeys); triggerRef.current?.focus(); };
  }, [selected]);

  function openDrawer(row: DashboardRow, trigger: HTMLButtonElement) {
    triggerRef.current = trigger;
    setDrawerTab("overview");
    setSelected(row);
  }

  function changeSort(key: SortKey) {
    setSort((current) => current.key === key ? { key, direction: current.direction === "asc" ? "desc" : "asc" } : { key, direction: "asc" });
  }

  function SortIcon({ column }: { column: SortKey }) {
    if (sort.key !== column) return null;
    return sort.direction === "asc" ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />;
  }

  function exportRows() {
    const header = ["Name", "Details", "Category", "Date", "Status", "Correlation ID"];
    const body = filtered.map((row) => [row.primary, row.secondary, row.category ?? "", row.timestamp ?? "", row.status, row.correlationId ?? ""]);
    const csv = [header, ...body].map((line) => line.map((value) => csvValue(value)).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "cloptyx-export.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function toggleColumn(column: ColumnKey) {
    setVisibleColumns((current) => current.includes(column) ? current.filter((item) => item !== column) : [...current, column]);
  }

  return <>
    <section className="surface-panel min-w-0 overflow-hidden">
      <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
        <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-md bg-slate-100 px-3 ring-1 ring-transparent focus-within:bg-white focus-within:ring-blue-500 dark:bg-slate-950/70 dark:focus-within:bg-slate-950"><Search className="size-4 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search current records" aria-label="Search current records" className="min-w-0 flex-1 bg-transparent text-sm outline-none" /></label>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Filter by status" value={status} onChange={(event) => setStatus(event.target.value)} className="h-10 min-w-0 rounded-md bg-slate-100 px-3 text-sm outline-none ring-1 ring-transparent focus:ring-blue-500 dark:bg-slate-950/70"><option value="all">All statuses</option>{statuses.map((value) => <option key={value} value={value}>{value}</option>)}</select>
          <div className="relative hidden sm:block"><button onClick={() => setColumnsOpen((value) => !value)} aria-expanded={columnsOpen} className="flex h-10 items-center gap-2 rounded-md px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"><Columns3 className="size-4" />Columns</button>{columnsOpen && <div className="surface-raised absolute right-0 top-11 z-20 w-48 border border-slate-200 p-2 dark:border-slate-700">{(["details", "category", "date", "status"] as ColumnKey[]).map((column) => <label key={column} className="flex items-center gap-2 rounded px-2 py-2 text-sm capitalize hover:bg-slate-50 dark:hover:bg-slate-800"><input type="checkbox" checked={visibleColumns.includes(column)} onChange={() => toggleColumn(column)} />{column}</label>)}</div>}</div>
          <button onClick={exportRows} disabled={!filtered.length} className="flex h-10 items-center gap-2 rounded-md px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-800"><Download className="size-4" /><span className="hidden sm:inline">Export</span></button>
        </div>
      </div>

      <div className="min-w-0 border-t border-slate-100 dark:border-slate-800">
        <table className="w-full table-fixed border-collapse text-left">
          <thead className="sticky top-0 z-10 bg-slate-50/95 text-[11px] uppercase tracking-wide text-slate-500 backdrop-blur dark:bg-slate-950/95 dark:text-slate-400"><tr>
            <th className="w-auto px-4 py-3 font-semibold"><button onClick={() => changeSort("primary")} className="flex items-center gap-1">Name / activity<SortIcon column="primary" /></button></th>
            {visibleColumns.includes("details") && <th className="hidden w-[34%] px-4 py-3 font-semibold lg:table-cell">Details</th>}
            {visibleColumns.includes("category") && <th className="hidden w-36 px-4 py-3 font-semibold xl:table-cell">Category</th>}
            {visibleColumns.includes("date") && <th className="hidden w-44 px-4 py-3 font-semibold md:table-cell"><button onClick={() => changeSort("timestamp")} className="flex items-center gap-1">Date<SortIcon column="timestamp" /></button></th>}
            {visibleColumns.includes("status") && <th className="hidden w-32 px-4 py-3 font-semibold sm:table-cell"><button onClick={() => changeSort("status")} className="flex items-center gap-1">Status<SortIcon column="status" /></button></th>}
            <th className="w-14 px-3 py-3"><span className="sr-only">Actions</span></th>
          </tr></thead>
          <tbody>{visible.map((row) => { const date = validDate(row.timestamp); return <tr key={row.id} className="border-t border-slate-100 transition hover:bg-blue-50/40 dark:border-slate-800 dark:hover:bg-blue-950/20">
            <td className="min-w-0 px-4 py-3.5 align-top"><span className="block truncate text-sm font-semibold text-slate-900 dark:text-white" title={row.primary}>{row.primary}</span><span className="mt-1 block truncate text-xs text-slate-500 lg:hidden" title={row.secondary}>{row.secondary}</span><span className="mt-2 block sm:hidden"><StatusChip value={row.status} /></span></td>
            {visibleColumns.includes("details") && <td className="hidden px-4 py-3.5 align-top text-sm text-slate-600 dark:text-slate-300 lg:table-cell"><span className="line-clamp-2 leading-5" title={row.secondary}>{row.secondary}</span></td>}
            {visibleColumns.includes("category") && <td className="hidden truncate px-4 py-3.5 text-sm text-slate-500 xl:table-cell" title={row.category ?? "Not reported"}>{row.category ?? "-"}</td>}
            {visibleColumns.includes("date") && <td className="hidden whitespace-nowrap px-4 py-3.5 text-xs text-slate-500 md:table-cell">{date ? date.toLocaleString() : "-"}</td>}
            {visibleColumns.includes("status") && <td className="hidden px-4 py-3.5 sm:table-cell"><StatusChip value={row.status} /></td>}
            <td className="px-3 py-3.5 text-right align-top"><button onClick={(event) => openDrawer(row, event.currentTarget)} aria-label={`View details for ${row.primary}`} title="View details" className="grid size-8 place-items-center rounded-md text-blue-700 transition hover:bg-blue-100 dark:text-blue-300 dark:hover:bg-blue-950"><PanelRightOpen className="size-4" /></button></td>
          </tr>; })}</tbody>
          {!visible.length && <tbody><tr><td colSpan={6} className="px-4 py-14 text-center text-sm text-slate-500">No records match the current filters.</td></tr></tbody>}
        </table>
      </div>

      <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-sm text-slate-500 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-3"><span>{filtered.length} records</span><label>Rows <select value={pageSize} onChange={(event) => setPageSize(Number(event.target.value))} className="ml-1 rounded bg-slate-100 px-2 py-1 outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800"><option value={15}>15</option><option value={30}>30</option><option value={50}>50</option></select></label></div><div className="flex items-center gap-2"><button aria-label="Previous page" disabled={page === 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="grid size-8 place-items-center rounded-md hover:bg-slate-100 disabled:opacity-40 dark:hover:bg-slate-800"><ChevronLeft className="size-4" /></button><span className="tabular-nums">{page} / {pages}</span><button aria-label="Next page" disabled={page === pages} onClick={() => setPage((value) => Math.min(pages, value + 1))} className="grid size-8 place-items-center rounded-md hover:bg-slate-100 disabled:opacity-40 dark:hover:bg-slate-800"><ChevronRight className="size-4" /></button></div></div>
    </section>

    {selected && <div className="fixed inset-0 z-[70] flex justify-end" role="dialog" aria-modal="true" aria-labelledby="record-details-title"><button aria-label="Close details backdrop" onClick={() => setSelected(null)} className="absolute inset-0 bg-slate-950/45 backdrop-blur-[2px]" /><aside ref={drawerRef} className="relative flex h-[100dvh] w-full max-w-[560px] flex-col bg-[var(--surface-raised)] shadow-2xl">
      <header className="sticky top-0 z-10 flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 bg-[var(--surface-raised)] px-5 py-5 dark:border-slate-700 sm:px-6"><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-300">Record details</p><h2 id="record-details-title" className="mt-2 break-words text-xl font-semibold text-slate-950 dark:text-white">{selected.primary}</h2></div><button aria-label="Close details" onClick={() => setSelected(null)} className="grid size-9 shrink-0 place-items-center rounded-md bg-slate-100 transition hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"><X className="size-4" /></button></header>
      <div className="shrink-0 overflow-x-auto border-b border-slate-200 px-5 dark:border-slate-700 sm:px-6" role="tablist" aria-label="Record information">{(["overview", "details", "raw", "reference"] as DrawerTab[]).map((tab) => <button key={tab} role="tab" aria-selected={drawerTab === tab} onClick={() => setDrawerTab(tab)} className={`mr-5 whitespace-nowrap border-b-2 py-3 text-xs font-semibold capitalize ${drawerTab === tab ? "border-blue-600 text-blue-700 dark:text-blue-300" : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"}`}>{tab === "raw" ? "Raw data" : tab === "reference" ? "Microsoft reference" : tab}</button>)}</div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-6">
        {drawerTab === "overview" && <div className="space-y-6"><div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Current status</p><div className="mt-3"><StatusChip value={selected.status} /></div></div><div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Summary</p><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700 dark:text-slate-300">{selected.secondary || "No summary was returned."}</p></div></div>}
        {drawerTab === "details" && <dl className="grid gap-6 text-sm"><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Category</dt><dd className="mt-2 text-slate-800 dark:text-slate-200">{selected.category ?? "Not reported"}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Date</dt><dd className="mt-2 text-slate-800 dark:text-slate-200">{validDate(selected.timestamp)?.toLocaleString() ?? "Not reported"}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Full description</dt><dd className="mt-2 whitespace-pre-wrap break-words leading-7 text-slate-700 dark:text-slate-300">{selected.secondary || "No additional details were returned."}</dd></div></dl>}
        {drawerTab === "raw" && <dl className="space-y-5 text-sm"><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Record ID</dt><dd className="mt-2 break-all font-mono text-xs">{selected.id}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Timestamp</dt><dd className="mt-2 break-all font-mono text-xs">{selected.timestamp ?? "Not returned"}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Correlation ID</dt><dd className="mt-2 break-all font-mono text-xs">{selected.correlationId ?? "Not returned"}</dd></div></dl>}
        {drawerTab === "reference" && <div className="text-sm leading-7 text-slate-600 dark:text-slate-300"><p>This record is normalized from the Microsoft Graph response used by this module.</p><p className="mt-4">Use the record and correlation identifiers when investigating the corresponding resource in Microsoft administration portals.</p></div>}
      </div>
    </aside></div>}
  </>;
}

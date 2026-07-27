"use client";

import { ArrowDown, ArrowSquareOut, ArrowUp, Check, Clipboard, Columns, DownloadSimple, SidebarSimple } from "@phosphor-icons/react/ssr";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import type { DashboardRow } from "@/lib/graph/types";
import { SearchInput } from "@/components/forms/SearchInput";
import { DetailsDrawer } from "@/components/overlays/DetailsDrawer";
import { safeSpreadsheetCell } from "@/lib/compliance/content";
import { PaginationControls } from "@/components/tables/PaginationControls";

type SortKey = "primary" | "status" | "timestamp";
type ColumnKey = "details" | "category" | "date" | "status";
type DrawerTab = "overview" | "details" | "raw" | "reference";

function validDate(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function csvValue(value: string) {
  return `"${safeSpreadsheetCell(value).replaceAll('"', '""')}"`;
}

function statusClass(status: string) {
  const value = status.toLowerCase();
  if (/critical|expired|failed|noncompliant|disabled|unverified/.test(value)) return "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-200";
  if (/warning|review|expiring|unknown|other/.test(value)) return "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-200";
  if (/active|enabled|compliant|verified|live|available|current/.test(value)) return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200";
  return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200";
}

function StatusChip({ value }: { value: string }) {
  return <span className={`inline-flex max-w-full rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClass(value)}`}><span className="truncate">{value}</span></span>;
}

export function DataTable({ rows, initialStatus = "all" }: { rows: DashboardRow[]; initialStatus?: string }) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [status, setStatus] = useState(initialStatus);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [sort, setSort] = useState<{ key: SortKey; direction: "asc" | "desc" }>({ key: "timestamp", direction: "desc" });
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState<ColumnKey[]>(["details", "category", "date", "status"]);
  const [selected, setSelected] = useState<DashboardRow | null>(null);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>("overview");
  const [rawQuery, setRawQuery] = useState("");
  const [copied, setCopied] = useState(false);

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
  function openDrawer(row: DashboardRow) {
    setDrawerTab("overview");
    setRawQuery("");
    setCopied(false);
    setSelected(row);
  }

  const rawJson = useMemo(() => selected ? JSON.stringify(selected.raw ?? selected, null, 2) : "", [selected]);
  const filteredRawJson = useMemo(() => {
    const needle = rawQuery.trim().toLowerCase();
    if (!needle) return rawJson;
    return rawJson.split("\n").filter((line) => line.toLowerCase().includes(needle)).join("\n") || "No JSON properties match this search.";
  }, [rawJson, rawQuery]);

  async function copyRawJson() {
    await navigator.clipboard.writeText(rawJson);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  function downloadRawJson() {
    const url = URL.createObjectURL(new Blob([rawJson], { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${selected?.primary.replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "record"}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function changeSort(key: SortKey) {
    setSort((current) => current.key === key ? { key, direction: current.direction === "asc" ? "desc" : "asc" } : { key, direction: "asc" });
  }

  function SortIcon({ column }: { column: SortKey }) {
    if (sort.key !== column) return null;
    return sort.direction === "asc" ? <ArrowUp className="size-3" weight="bold" /> : <ArrowDown className="size-3" weight="bold" />;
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
      <div className="flex flex-col gap-3 border-t-2 border-t-[var(--accent)] p-4 lg:flex-row lg:items-center">
        <SearchInput value={query} onChange={setQuery} placeholder="Search current records" label="Search current records" className="flex-1" />
        <div className="flex flex-wrap gap-2">
          <select aria-label="Filter by status" value={status} onChange={(event) => setStatus(event.target.value)} className="h-10 min-w-0 rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-3 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]"><option value="all">All statuses</option>{statuses.map((value) => <option key={value} value={value}>{value}</option>)}</select>
          <div className="relative hidden sm:block"><button onClick={() => setColumnsOpen((value) => !value)} aria-expanded={columnsOpen} className="flex h-10 items-center gap-2 rounded-md px-3 text-sm font-medium text-[var(--text-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--text-strong)]"><Columns className="size-4" weight="duotone" />Columns</button>{columnsOpen && <div className="surface-raised absolute right-0 top-11 z-20 w-48 border border-[var(--border)] p-2">{(["details", "category", "date", "status"] as ColumnKey[]).map((column) => <label key={column} className="flex items-center gap-2 rounded px-2 py-2 text-sm capitalize hover:bg-[var(--surface-muted)]"><input type="checkbox" checked={visibleColumns.includes(column)} onChange={() => toggleColumn(column)} />{column}</label>)}</div>}</div>
          <button onClick={exportRows} disabled={!filtered.length} className="flex h-10 items-center gap-2 rounded-md px-3 text-sm font-medium text-[var(--text-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--text-strong)] disabled:opacity-40"><DownloadSimple className="size-4" weight="duotone" /><span className="hidden sm:inline">Export</span></button>
        </div>
      </div>

      <div className="min-w-0 border-t border-slate-100 dark:border-slate-800">
        <table className="w-full table-fixed border-collapse text-left">
          <thead className="sticky top-0 z-10 bg-[var(--surface-muted)]/95 font-mono text-[10px] text-[var(--text-muted)] backdrop-blur"><tr>
            <th className="w-auto px-4 py-3 font-semibold"><button onClick={() => changeSort("primary")} className="flex items-center gap-1">Name / activity<SortIcon column="primary" /></button></th>
            {visibleColumns.includes("details") && <th className="hidden w-[34%] px-4 py-3 font-semibold lg:table-cell">Details</th>}
            {visibleColumns.includes("category") && <th className="hidden w-36 px-4 py-3 font-semibold xl:table-cell">Category</th>}
            {visibleColumns.includes("date") && <th className="hidden w-44 px-4 py-3 font-semibold md:table-cell"><button onClick={() => changeSort("timestamp")} className="flex items-center gap-1">Date<SortIcon column="timestamp" /></button></th>}
            {visibleColumns.includes("status") && <th className="hidden w-32 px-4 py-3 font-semibold sm:table-cell"><button onClick={() => changeSort("status")} className="flex items-center gap-1">Status<SortIcon column="status" /></button></th>}
            <th className="w-14 px-3 py-3"><span className="sr-only">Actions</span></th>
          </tr></thead>
          <tbody>{visible.map((row) => { const date = validDate(row.timestamp); return <tr key={row.id} className="border-t border-[var(--border)] transition hover:bg-[var(--accent-soft)]">
            <td className="min-w-0 px-4 py-3.5 align-top"><span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">{row.primary}</span><span className="mt-1 block truncate text-xs text-slate-500 lg:hidden">{row.secondary}</span><span className="mt-2 block sm:hidden"><StatusChip value={row.status} /></span></td>
            {visibleColumns.includes("details") && <td className="hidden px-4 py-3.5 align-top text-sm text-slate-600 dark:text-slate-300 lg:table-cell"><span className="line-clamp-2 leading-5">{row.secondary}</span></td>}
            {visibleColumns.includes("category") && <td className="hidden truncate px-4 py-3.5 text-sm text-slate-500 xl:table-cell">{row.category ?? "-"}</td>}
            {visibleColumns.includes("date") && <td className="hidden whitespace-nowrap px-4 py-3.5 text-xs text-slate-500 md:table-cell">{date ? date.toLocaleString() : "-"}</td>}
            {visibleColumns.includes("status") && <td className="hidden px-4 py-3.5 sm:table-cell"><StatusChip value={row.status} /></td>}
            <td className="px-3 py-3.5 text-right align-top"><button onClick={() => openDrawer(row)} aria-label={`View details for ${row.primary}`} className="grid size-8 place-items-center rounded-md text-[var(--accent)] transition hover:bg-[var(--accent-soft)]"><SidebarSimple className="size-4" weight="duotone" /></button></td>
          </tr>; })}</tbody>
          {!visible.length && <tbody><tr><td colSpan={6} className="px-4 py-14 text-center text-sm text-slate-500">No records match the current filters.</td></tr></tbody>}
        </table>
      </div>

      <PaginationControls page={Math.min(page, pages)} pages={pages} pageSize={pageSize} total={filtered.length} onPage={setPage} onPageSize={setPageSize} />
    </section>

    <DetailsDrawer open={Boolean(selected)} title={selected?.primary ?? "Record details"} eyebrow="Record details" close={() => setSelected(null)}>{selected && <><div className="-mx-5 -mt-6 mb-6 overflow-x-auto border-b border-slate-200 px-5 dark:border-slate-700 sm:-mx-6 sm:px-6" role="tablist" aria-label="Record information">{(["overview", "details", "raw", "reference"] as DrawerTab[]).map((tab) => <button key={tab} role="tab" aria-selected={drawerTab === tab} onClick={() => setDrawerTab(tab)} className={`mr-5 whitespace-nowrap border-b-2 py-3 text-xs font-semibold capitalize ${drawerTab === tab ? "border-blue-600 text-blue-700 dark:text-blue-300" : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"}`}>{tab === "raw" ? "Raw data" : tab === "reference" ? "Microsoft reference" : tab}</button>)}</div>
        {drawerTab === "overview" && <div className="space-y-6"><div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Current status</p><div className="mt-3"><StatusChip value={selected.status} /></div></div><div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Summary</p><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700 dark:text-slate-300">{selected.secondary || "No summary was returned."}</p></div></div>}
        {drawerTab === "details" && <div className="space-y-6"><dl className="grid gap-6 text-sm"><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Category</dt><dd className="mt-2 text-slate-800 dark:text-slate-200">{selected.category ?? "Not reported"}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Date</dt><dd className="mt-2 text-slate-800 dark:text-slate-200">{validDate(selected.timestamp)?.toLocaleString() ?? "Not reported"}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Full description</dt><dd className="mt-2 whitespace-pre-wrap break-words leading-7 text-slate-700 dark:text-slate-300">{selected.secondary || "No additional details were returned."}</dd></div></dl>{selected.properties && <dl className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)]">{Object.entries(selected.properties).map(([key, value]) => <div key={key} className="grid gap-1 px-4 py-3 sm:grid-cols-[180px_1fr]"><dt className="break-words text-xs font-semibold text-[var(--text-muted)]">{key}</dt><dd className="min-w-0 break-words text-sm text-[var(--text-strong)]">{typeof value === "object" ? <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-xs">{JSON.stringify(value, null, 2)}</pre> : String(value)}</dd></div>)}</dl>}</div>}
        {drawerTab === "raw" && <div className="space-y-3"><div className="flex flex-col gap-2 sm:flex-row"><SearchInput value={rawQuery} onChange={setRawQuery} placeholder="Search JSON properties" label="Search raw JSON" className="flex-1" /><button type="button" onClick={copyRawJson} className="flex h-10 items-center justify-center gap-2 rounded-md border border-[var(--border)] px-3 text-xs font-semibold hover:bg-[var(--surface-muted)]">{copied ? <Check className="size-4" /> : <Clipboard className="size-4" />}{copied ? "Copied" : "Copy"}</button><button type="button" onClick={downloadRawJson} className="flex h-10 items-center justify-center gap-2 rounded-md border border-[var(--border)] px-3 text-xs font-semibold hover:bg-[var(--surface-muted)]"><DownloadSimple className="size-4" />JSON</button></div><pre className="max-h-[65dvh] overflow-auto rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-4 font-mono text-xs leading-6 text-[var(--text)]">{filteredRawJson}</pre></div>}
        {drawerTab === "reference" && <div className="space-y-5 text-sm leading-7 text-slate-600 dark:text-slate-300">{selected.reference ? <><dl className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)]"><div className="p-4"><dt className="text-xs font-semibold uppercase text-[var(--text-muted)]">Graph resource</dt><dd className="mt-1 text-[var(--text-strong)]">{selected.reference.resource}</dd></div><div className="p-4"><dt className="text-xs font-semibold uppercase text-[var(--text-muted)]">Endpoint</dt><dd className="mt-1 break-all font-mono text-xs text-[var(--text-strong)]">{selected.reference.apiVersion} {selected.reference.endpoint}</dd></div><div className="p-4"><dt className="text-xs font-semibold uppercase text-[var(--text-muted)]">Object ID</dt><dd className="mt-1 break-all font-mono text-xs text-[var(--text-strong)]">{selected.id}</dd></div></dl><div className="flex flex-wrap gap-2">{selected.reference.documentationUrl && <a href={selected.reference.documentationUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-md bg-[var(--accent-soft)] px-3 py-2 font-semibold text-[var(--accent)]">Microsoft Graph documentation<ArrowSquareOut className="size-4" /></a>}{selected.reference.portalUrl && <a href={selected.reference.portalUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-md border border-[var(--border)] px-3 py-2 font-semibold text-[var(--text-strong)]">Open Microsoft portal<ArrowSquareOut className="size-4" /></a>}</div></> : <p>No Microsoft resource reference was returned for this record.</p>}</div>}
    </>}</DetailsDrawer>
  </>;
}

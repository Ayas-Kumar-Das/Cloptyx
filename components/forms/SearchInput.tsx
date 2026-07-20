"use client";

import { Search, X } from "lucide-react";

export function SearchInput({ value, onChange, placeholder, label, className = "" }: { value: string; onChange: (value: string) => void; placeholder: string; label: string; className?: string }) {
  return <label className={`flex h-10 min-w-0 items-center gap-2 rounded-md border border-transparent bg-slate-100 px-3 transition focus-within:border-blue-500 focus-within:bg-white focus-within:ring-1 focus-within:ring-blue-500 dark:bg-slate-950/70 dark:focus-within:bg-slate-950 ${className}`}><Search className="size-4 shrink-0 text-slate-400" aria-hidden="true" /><input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} aria-label={label} className="min-w-0 flex-1 border-0 bg-transparent p-0 text-sm outline-none ring-0 focus:outline-none focus:ring-0" />{value && <button type="button" aria-label={`Clear ${label.toLowerCase()}`} onClick={() => onChange("")} className="grid size-6 shrink-0 place-items-center rounded text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"><X className="size-4" /></button>}</label>;
}

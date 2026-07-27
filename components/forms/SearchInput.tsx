"use client";

import { MagnifyingGlass, X } from "@phosphor-icons/react/ssr";

export function SearchInput({ value, onChange, placeholder, label = placeholder, className = "" }: { value: string; onChange: (value: string) => void; placeholder: string; label?: string; className?: string }) {
  return <label className={`search-field flex h-10 min-w-0 items-center gap-2 border border-[var(--border)] bg-[var(--surface-muted)] px-3 focus-within:border-[var(--accent)] focus-within:bg-[var(--surface)] focus-within:ring-1 focus-within:ring-[var(--accent)] ${className}`}><MagnifyingGlass className="search-field-icon size-4 shrink-0 text-[var(--text-muted)]" weight="bold" aria-hidden="true" /><input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} aria-label={label} className="min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-[var(--text-strong)] outline-none placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-0" />{value && <button type="button" aria-label={`Clear ${label.toLowerCase()}`} onClick={() => onChange("")} className="grid size-6 shrink-0 place-items-center rounded-lg text-[var(--text-muted)] transition hover:bg-[var(--surface-strong)] hover:text-[var(--text-strong)]"><X className="size-4" weight="bold" /></button>}</label>;
}

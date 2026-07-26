"use client";

import { MagnifyingGlass, X } from "@phosphor-icons/react/ssr";

export function SearchInput({ value, onChange, placeholder, label = placeholder, className = "" }: { value: string; onChange: (value: string) => void; placeholder: string; label?: string; className?: string }) {
  return <label className={`search-field relative flex h-10 min-w-0 items-center border ${className}`}><MagnifyingGlass className="search-field-icon pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[var(--text-muted)]" weight="bold" aria-hidden="true" /><input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} aria-label={label} className="h-full min-w-0 flex-1 border-0 bg-transparent py-0 pl-10 pr-9 text-sm text-[var(--text-strong)] outline-none placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-0" />{value && <button type="button" aria-label={`Clear ${label.toLowerCase()}`} onClick={() => onChange("")} className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-[var(--text-muted)] transition hover:bg-[var(--surface-strong)] hover:text-[var(--text-strong)]"><X className="size-4" weight="bold" /></button>}</label>;
}

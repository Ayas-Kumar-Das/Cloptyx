"use client";

import Link from "next/link";
import { Check, Cookie, LockKey, ShieldCheck } from "@phosphor-icons/react/ssr";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { useCookieConsent } from "./CookieConsentProvider";
import { CONSENT_VERSION, cookieCategories, cookieInventory, localPreferenceInventory, type ConsentPreferences } from "@/lib/privacy/catalog";

export function CookieSettings() {
  const { preferences, ready, savePreferences, resetPreferences } = useCookieConsent();
  const [draft, setDraft] = useState<ConsentPreferences>(preferences);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (ready) setDraft(preferences);
  }, [preferences, ready]);

  function toggleFunctional() {
    setDraft((current) => ({ ...current, functional: !current.functional }));
  }

  async function save() {
    await savePreferences(draft);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  }

  if (!ready) return <div className="grid min-h-[50vh] place-items-center text-sm text-[var(--text-muted)]">Loading privacy preferences...</div>;

  return <main className="min-h-screen bg-[var(--app-bg)] p-4 text-[var(--text)] md:p-8">
    <div className="mx-auto max-w-6xl">
      <header className="surface-raised flex flex-col gap-5 border border-[var(--border)] p-6 md:flex-row md:items-center md:justify-between">
        <div><div className="flex items-center gap-3"><Logo size={52} /><span className="text-xl font-semibold text-[var(--text-strong)]">Cloptyx</span></div><h1 className="mt-6 text-3xl font-semibold text-[var(--text-strong)]">Cookie settings</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--text-muted)]">Review essential security cookies and control optional browser preferences. Analytics and marketing technologies are not active.</p></div>
        <div className="flex gap-2"><Link href="/dashboard/settings" className="inline-flex h-10 items-center rounded-lg border border-[var(--border)] px-4 text-sm font-semibold">Return to settings</Link><button onClick={save} className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-white"><Check className="size-4" weight="bold" />Save preferences</button></div>
      </header>

      <section className="mt-6 grid gap-4 md:grid-cols-2" aria-label="Cookie categories">
        {cookieCategories.map((category) => {
          const active = category.id === "essential" || (category.id === "functional" && draft.functional);
          return <article key={category.id} className="surface-panel flex min-h-44 flex-col justify-between border border-[var(--border)] p-5">
            <div className="flex items-start justify-between gap-4"><div className="flex gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[var(--surface-muted)] text-[var(--accent)]">{category.id === "essential" ? <LockKey className="size-5" weight="duotone" /> : category.id === "functional" ? <Cookie className="size-5" weight="duotone" /> : <ShieldCheck className="size-5" weight="duotone" />}</span><div><h2 className="font-semibold text-[var(--text-strong)]">{category.title}</h2><p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">{category.description}</p></div></div>
              {category.id === "functional" ? <button type="button" role="switch" aria-checked={draft.functional} onClick={toggleFunctional} className={`relative h-7 w-12 shrink-0 rounded-full border transition ${draft.functional ? "border-[var(--accent)] bg-[var(--accent)]" : "border-[var(--border)] bg-[var(--surface-muted)]"}`}><span className={`absolute top-1 size-5 rounded-full bg-white shadow transition-transform ${draft.functional ? "translate-x-5" : "translate-x-1"}`} /></button> : <span className="text-xs font-semibold text-[var(--text-muted)]">{active ? "Always active" : "Not used"}</span>}
            </div>
          </article>;
        })}
      </section>

      <section className="surface-panel mt-6 overflow-hidden border border-[var(--border)]">
        <div className="border-b border-[var(--border)] p-5"><h2 className="font-semibold text-[var(--text-strong)]">Cookie inventory</h2><p className="mt-1 text-sm text-[var(--text-muted)]">Authentication cookies are HttpOnly and unavailable to browser scripts.</p></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-[var(--surface-muted)] text-xs text-[var(--text-muted)]"><tr><th className="p-4">Name</th><th className="p-4">Purpose</th><th className="p-4">Provider</th><th className="p-4">Retention</th><th className="p-4">Type</th></tr></thead><tbody>{cookieInventory.map((item) => <tr key={item.name} className="border-t border-[var(--border)]"><td className="p-4 font-mono text-xs text-[var(--text-strong)]">{item.name}</td><td className="p-4 text-[var(--text-muted)]">{item.purpose}</td><td className="p-4">{item.provider}</td><td className="p-4">{item.retention}</td><td className="p-4">{item.party}</td></tr>)}</tbody></table></div>
      </section>

      <section className="surface-panel mt-6 border border-[var(--border)] p-5"><h2 className="font-semibold text-[var(--text-strong)]">Local browser preferences</h2><p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">These values contain interface choices only. They never contain tokens, passwords, roles, permissions, user profiles, invitation codes, or Microsoft Graph responses.</p><div className="mt-4 grid gap-3 md:grid-cols-3">{localPreferenceInventory.map((item) => <div key={item.key} className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-4"><p className="text-sm font-semibold">{item.name}</p><p className="mt-1 break-all font-mono text-[11px] text-[var(--text-muted)]">{item.key}</p></div>)}</div></section>

      <footer className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm text-[var(--text-muted)]"><span>Consent framework version {CONSENT_VERSION}</span><div className="flex gap-4"><Link href="/cookie-policy">Cookie Policy</Link><Link href="/privacy">Privacy</Link><button onClick={async () => { await resetPreferences(); setDraft({ essential: true, functional: false, analytics: false, marketing: false }); }}>Reset preferences</button></div></footer>
      {saved && <div role="status" aria-live="polite" className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-5 py-3 text-sm font-semibold shadow-[var(--shadow-card)]">Preferences saved</div>}
    </div>
  </main>;
}

"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { Bell, ChevronDown, ChevronRight, LogOut, Menu, Moon, Search, Settings, Sun, User, X } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { useTheme } from "@/components/theme/ThemeProvider";
import { LoadingScreen } from "@/components/states/LoadingScreen";
import { navigation, navigationItems } from "@/lib/navigation";

type Organization = { id: string; name: string; primaryDomain?: string | null; signedInUser?: { name?: string; email?: string } | null };

function Sidebar({ close }: { close?: () => void }) {
  const pathname = usePathname();
  const activeGroup = navigation.find((group) => group.items.some((item) => pathname === `/dashboard/${item.slug}`))?.title;
  const [openGroups, setOpenGroups] = useState<string[]>([]);
  useEffect(() => {
    const stored = localStorage.getItem("cloptyx-navigation-groups");
    let initial = [activeGroup ?? "Overview"];
    try { if (stored) initial = JSON.parse(stored) as string[]; } catch { localStorage.removeItem("cloptyx-navigation-groups"); }
    setOpenGroups(initial.includes(activeGroup ?? "") ? initial : [...initial, activeGroup ?? "Overview"]);
  }, [activeGroup]);
  function toggle(title: string) {
    setOpenGroups((current) => {
      const next = current.includes(title) ? current.filter((item) => item !== title) : [...current, title];
      localStorage.setItem("cloptyx-navigation-groups", JSON.stringify(next));
      return next;
    });
  }
  return <aside className="flex h-full w-[272px] shrink-0 flex-col border-r border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#0d1625]">
    <div className="flex h-[72px] shrink-0 items-center gap-3 px-5"><Logo size={56} /><div><p className="text-[15px] font-semibold text-slate-950 dark:text-white">Cloptyx</p><p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">Microsoft 365 workspace</p></div></div>
    <nav aria-label="Primary navigation" className="app-scrollbar min-h-0 flex-1 overflow-y-auto px-3 pb-5 pt-1">{navigation.map((group) => {
      const open = openGroups.includes(group.title);
      return <div key={group.title} className="mb-1.5"><button onClick={() => toggle(group.title)} aria-expanded={open} className="flex h-9 w-full items-center justify-between rounded-md px-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500 transition hover:bg-slate-100/70 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800/60 dark:hover:text-slate-300"><span>{group.title}</span>{open ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}</button>{open && <div className="mb-3 space-y-1">{group.items.map((item) => { const active = pathname === `/dashboard/${item.slug}`; return <Link key={item.slug} href={`/dashboard/${item.slug}`} onClick={close} aria-current={active ? "page" : undefined} className={`relative flex min-h-10 items-center gap-3 rounded-md px-3 py-2 text-[13px] font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 ${active ? "bg-blue-50 text-blue-800 shadow-sm dark:bg-blue-950/60 dark:text-blue-200" : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white"}`}>{active && <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-blue-600 dark:bg-blue-400" />}<item.icon className={`size-4 shrink-0 ${active ? "text-blue-600 dark:text-blue-300" : "text-slate-400"}`} /><span className="min-w-0 flex-1 truncate" title={item.label}>{item.label}</span>{item.availability === "planned" && <span className="text-[10px] font-normal text-slate-400">Soon</span>}</Link>; })}</div>}</div>;
    })}</nav>
  </aside>;
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const { resolvedTheme, toggleTheme } = useTheme();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [tenantOpen, setTenantOpen] = useState(false);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const mobileRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const profileButtonRef = useRef<HTMLButtonElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const tenantRef = useRef<HTMLDivElement>(null);

  useEffect(() => { if (status === "unauthenticated") router.replace("/"); }, [router, status]);
  useEffect(() => {
    function keyHandler(event: KeyboardEvent) {
      if (event.key === "Escape") { setMobileOpen(false); setTenantOpen(false); setQuery(""); }
    }
    window.addEventListener("keydown", keyHandler);
    return () => window.removeEventListener("keydown", keyHandler);
  }, []);
  useEffect(() => {
    if (status !== "authenticated") return;
    const controller = new AbortController();
    fetch("/api/organization", { cache: "no-store", signal: controller.signal }).then(async (response) => {
      const payload = (await response.json()) as { data?: Organization };
      if (response.ok && payload.data) setOrganization(payload.data);
      else setOrganization(null);
    }).catch((error: unknown) => { if (!(error instanceof DOMException && error.name === "AbortError")) setOrganization(null); });
    return () => controller.abort();
  }, [status]);
  useEffect(() => {
    if (!mobileOpen || !mobileRef.current) return;
    const dialog = mobileRef.current;
    const focusable = [...dialog.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled])')];
    focusable[0]?.focus();
    function trap(event: KeyboardEvent) {
      if (event.key !== "Tab" || !focusable.length) return;
      const first = focusable[0]; const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    dialog.addEventListener("keydown", trap);
    return () => dialog.removeEventListener("keydown", trap);
  }, [mobileOpen]);
  useEffect(() => {
    if (!profileOpen || !profileMenuRef.current) return;
    profileMenuRef.current.querySelector<HTMLElement>("button")?.focus();
    function closeFromOutside(event: MouseEvent | FocusEvent) {
      if (!profileRef.current?.contains(event.target as Node)) setProfileOpen(false);
    }
    function closeFromEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setProfileOpen(false);
      profileButtonRef.current?.focus();
    }
    document.addEventListener("mousedown", closeFromOutside);
    document.addEventListener("focusin", closeFromOutside);
    document.addEventListener("keydown", closeFromEscape);
    return () => {
      document.removeEventListener("mousedown", closeFromOutside);
      document.removeEventListener("focusin", closeFromOutside);
      document.removeEventListener("keydown", closeFromEscape);
    };
  }, [profileOpen]);
  useEffect(() => {
    if (!tenantOpen) return;
    function closeTenant(event: MouseEvent) {
      if (!tenantRef.current?.contains(event.target as Node)) setTenantOpen(false);
    }
    document.addEventListener("mousedown", closeTenant);
    return () => document.removeEventListener("mousedown", closeTenant);
  }, [tenantOpen]);
  const results = useMemo(() => deferredQuery ? navigationItems.filter((item) => `${item.label} ${item.category}`.toLowerCase().includes(deferredQuery.toLowerCase())).slice(0, 10) : [], [deferredQuery]);
  const userName = organization?.signedInUser?.name ?? session?.user?.name ?? "Microsoft user";
  const userEmail = organization?.signedInUser?.email ?? session?.user?.email ?? "";
  if (status !== "authenticated") return <LoadingScreen fullScreen />;

  return <div className="h-screen overflow-hidden bg-[var(--app-bg)] text-slate-950 dark:text-slate-100">
    <div className="flex h-full"><div className="hidden h-full lg:block"><Sidebar /></div>
      {mobileOpen && <div ref={mobileRef} className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation"><button aria-label="Close navigation backdrop" onClick={() => setMobileOpen(false)} className="absolute inset-0 bg-slate-950/55 backdrop-blur-[2px]" /><div className="relative h-full shadow-2xl"><button aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="absolute right-3 top-4 z-10 grid size-9 place-items-center rounded-md bg-slate-100 dark:bg-slate-800"><X className="size-4" /></button><Sidebar close={() => setMobileOpen(false)} /></div></div>}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="relative z-40 flex h-[72px] shrink-0 items-center gap-2 border-b border-slate-200/80 bg-white/95 px-3 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-[#111a2b]/95 md:gap-3 md:px-6">
          <button aria-label="Open navigation" onClick={() => setMobileOpen(true)} className="grid size-10 shrink-0 place-items-center rounded-md bg-slate-100 transition hover:bg-slate-200 lg:hidden dark:bg-slate-800 dark:hover:bg-slate-700"><Menu className="size-5" /></button>
          <div className="shrink-0 lg:hidden"><Logo size={44} /></div>
          <div className="relative min-w-0 flex-1"><label className="flex h-10 max-w-xl items-center gap-2 rounded-md bg-slate-100 px-3 ring-1 ring-transparent transition focus-within:ring-2 focus-within:ring-blue-500 dark:bg-slate-800/80"><Search className="size-4 shrink-0 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search or jump to a module" aria-label="Search Cloptyx modules" className="min-w-0 flex-1 bg-transparent text-sm outline-none focus-visible:outline-none" />{query && <button aria-label="Clear search" onClick={() => setQuery("")} className="grid size-6 shrink-0 place-items-center rounded hover:bg-slate-200 dark:hover:bg-slate-700"><X className="size-4" /></button>}</label>{query && <div className="surface-raised absolute left-0 top-12 z-50 w-full max-w-xl overflow-hidden border border-slate-200 dark:border-slate-700">{results.length ? results.map((item) => <button key={item.slug} onClick={() => { setQuery(""); router.push(`/dashboard/${item.slug}`); }} className="flex w-full items-center justify-between px-4 py-3 text-left text-sm transition hover:bg-slate-50 dark:hover:bg-slate-800"><span className="font-medium">{item.label}</span><span className="text-xs text-slate-500">{item.category}</span></button>) : <p className="px-4 py-3 text-sm text-slate-500">No matching module</p>}</div>}</div>
          <div ref={tenantRef} className="relative hidden md:block"><button onClick={() => { setTenantOpen((value) => !value); setProfileOpen(false); }} className="flex h-10 max-w-56 items-center gap-2 rounded-md bg-slate-100 px-3 text-sm font-medium transition hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"><span className="truncate">{organization?.name ?? "Connected tenant"}</span><ChevronDown className="size-4 shrink-0 text-slate-400" /></button>{tenantOpen && <div className="surface-raised absolute right-0 top-12 w-72 border border-slate-200 p-4 dark:border-slate-700"><p className="text-sm font-semibold">{organization?.name ?? "Microsoft 365 tenant"}</p><p className="mt-1 text-xs text-slate-500">{organization?.primaryDomain ?? "Domain unavailable"}</p><p className="mt-3 text-xs leading-5 text-slate-500">To connect another organization, sign out and choose another Microsoft account.</p></div>}</div>
          <button aria-label="Notifications" onClick={() => router.push("/dashboard/notifications")} className="grid size-10 shrink-0 place-items-center rounded-md text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"><Bell className="size-[18px]" /></button>
          <button aria-label={`Use ${resolvedTheme === "dark" ? "light" : "dark"} theme`} onClick={toggleTheme} className="grid size-10 shrink-0 place-items-center rounded-md text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">{resolvedTheme === "dark" ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}</button>
          <div ref={profileRef} className="relative"><button ref={profileButtonRef} aria-label="Open profile" aria-expanded={profileOpen} aria-haspopup="menu" onClick={() => { setProfileOpen((value) => !value); setTenantOpen(false); }} className="grid size-10 place-items-center rounded-full bg-slate-900 text-sm font-semibold text-white shadow-sm transition hover:shadow-md dark:bg-blue-600">{userName.charAt(0).toUpperCase()}</button>{profileOpen && <div ref={profileMenuRef} role="menu" className="surface-raised absolute right-0 top-12 w-64 overflow-hidden border border-slate-200 dark:border-slate-700"><div className="px-4 py-4"><p className="text-sm font-semibold">{userName}</p><p className="mt-1 truncate text-xs text-slate-500">{userEmail}</p></div><div className="border-t border-slate-100 py-1 dark:border-slate-800"><button role="menuitem" onClick={() => { setProfileOpen(false); router.push("/dashboard/tenant-settings"); }} className="flex h-11 w-full items-center gap-3 px-4 text-sm transition hover:bg-slate-50 dark:hover:bg-slate-800"><User className="size-4" />Tenant profile</button><button role="menuitem" onClick={() => { setProfileOpen(false); router.push("/dashboard/settings"); }} className="flex h-11 w-full items-center gap-3 px-4 text-sm transition hover:bg-slate-50 dark:hover:bg-slate-800"><Settings className="size-4" />Account settings</button><button role="menuitem" onClick={async () => { setProfileOpen(false); sessionStorage.clear(); await signOut({ callbackUrl: "/" }); }} className="flex h-11 w-full items-center gap-3 px-4 text-sm text-red-600 transition hover:bg-red-50 dark:hover:bg-red-950"><LogOut className="size-4" />Sign out</button></div></div>}</div>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden" id="main-content">{children}</main>
      </div>
    </div>
  </div>;
}

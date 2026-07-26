/* eslint-disable @next/next/no-html-link-for-pages */
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { AppWindow, Bell, CaretDown, CaretLeft, CaretRight, CheckCircle, DeviceMobile, Gauge, Gear, IdentificationBadge, Key, List, Pulse, Scales, ShareNetwork, ShieldCheck, SignOut, SlidersHorizontal, User, Wrench, X } from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react/dist/lib/types";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, FocusEvent as ReactFocusEvent, PointerEvent } from "react";
import { Logo } from "@/components/brand/Logo";
import { LoadingScreen } from "@/components/states/LoadingScreen";
import { navigation, navigationItems } from "@/lib/navigation";
import { SearchInput } from "@/components/forms/SearchInput";
import { AnimatedThemeToggler } from "@/components/ui/AnimatedThemeToggler";

type Organization = { id: string; name: string; primaryDomain?: string | null; signedInUser?: { name?: string; email?: string } | null };
type Tenant = { id: string; displayName: string; primaryDomain?: string | null; connectionStatus: string; health: string; lastSyncAt?: string | null; pinned: boolean };

const groupIcons: Record<string, Icon> = {
  Overview: Gauge,
  Security: ShieldCheck,
  Identity: IdentificationBadge,
  "Access Control": Key,
  "Devices & Intune": DeviceMobile,
  Applications: AppWindow,
  "Collaboration & Data": ShareNetwork,
  Governance: Scales,
  Operations: Pulse,
  Platform: SlidersHorizontal,
};

function Sidebar({
  close,
  collapsed = false,
  onCollapse,
}: {
  close?: () => void;
  collapsed?: boolean;
  onCollapse?: () => void;
}) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const activeGroup = navigation.find((group) => group.items.some((item) => pathname === `/dashboard/${item.slug}`))?.title;
  const [openGroup, setOpenGroup] = useState(activeGroup ?? "Overview");
  const [compactGroupState, setCompactGroupState] = useState<{ title: string; top: number; closing?: boolean } | null>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const compactCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const compactUnmountTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const stored = localStorage.getItem("cloptyx-navigation-groups");
    const storedGroup = stored && navigation.some((group) => group.title === stored) ? stored : null;
    const next = activeGroup ?? storedGroup ?? "Overview";
    setOpenGroup(next);
    localStorage.setItem("cloptyx-navigation-groups", next);
  }, [activeGroup]);
  function toggle(title: string) {
    setOpenGroup((current) => {
      const next = current === title ? "" : title;
      localStorage.setItem("cloptyx-navigation-groups", next);
      return next;
    });
  }
  function cancelCompactClose() {
    if (compactCloseTimer.current) {
      clearTimeout(compactCloseTimer.current);
      compactCloseTimer.current = null;
    }
    if (compactUnmountTimer.current) {
      clearTimeout(compactUnmountTimer.current);
      compactUnmountTimer.current = null;
    }
    setCompactGroupState((current) => current?.closing ? { ...current, closing: false } : current);
  }
  function showCompactGroup(title: string, target: HTMLElement) {
    cancelCompactClose();
    const sidebarTop = sidebarRef.current?.getBoundingClientRect().top ?? 0;
    setCompactGroupState({ title, top: target.getBoundingClientRect().top - sidebarTop, closing: false });
  }
  function scheduleCompactClose() {
    cancelCompactClose();
    compactCloseTimer.current = setTimeout(() => {
      setCompactGroupState((current) => current ? { ...current, closing: true } : current);
      compactUnmountTimer.current = setTimeout(() => setCompactGroupState(null), 160);
    }, 110);
  }
  function handleCompactBlur(event: ReactFocusEvent<HTMLElement>) {
    const nextTarget = event.relatedTarget;
    if (nextTarget instanceof Node && sidebarRef.current?.contains(nextTarget)) return;
    scheduleCompactClose();
  }
  useEffect(() => {
    setCompactGroupState(null);
  }, [collapsed, pathname]);
  useEffect(() => {
    function closeFromEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setCompactGroupState(null);
    }
    window.addEventListener("keydown", closeFromEscape);
    return () => {
      window.removeEventListener("keydown", closeFromEscape);
      cancelCompactClose();
    };
  }, []);
  const visibleNavigation = navigation.filter((group) => group.title !== "Platform" || session?.user?.role !== "ANALYST");
  const compactGroup = compactGroupState ? visibleNavigation.find((group) => group.title === compactGroupState.title) : null;
  return <aside ref={sidebarRef} className={`sidebar-shell relative flex h-full shrink-0 flex-col overflow-visible border ${collapsed ? "is-collapsed w-[82px]" : "w-[292px]"}`}>
    <div className={`sidebar-brand-lockup relative flex h-[82px] shrink-0 items-center justify-center px-2 ${collapsed ? "is-collapsed" : ""}`}><Logo size={54} /><p className="sidebar-brand overflow-hidden whitespace-nowrap text-[22px]" aria-hidden={collapsed}>Cloptyx</p><span className="sidebar-brand-rule" aria-hidden="true" /></div>
    {collapsed
      ? <nav aria-label="Primary navigation" className="sidebar-navigation sidebar-scrollbar-hidden flex min-h-0 flex-1 flex-col items-center gap-2 overflow-y-auto overflow-x-hidden px-2 py-4">{visibleNavigation.map((group) => {
        const active = activeGroup === group.title;
        const flyoutOpen = compactGroup?.title === group.title;
        const GroupIcon = groupIcons[group.title] ?? Wrench;
        return <Link key={group.title} href={`/dashboard/${group.items[0].slug}`} onPointerEnter={(event: PointerEvent<HTMLAnchorElement>) => showCompactGroup(group.title, event.currentTarget)} onPointerLeave={scheduleCompactClose} onFocus={(event) => showCompactGroup(group.title, event.currentTarget)} onBlur={handleCompactBlur} aria-label={`Open ${group.title}`} aria-current={active ? "page" : undefined} aria-expanded={flyoutOpen} className={`sidebar-rail-link relative grid size-11 shrink-0 place-items-center rounded-lg ${active ? "is-active" : ""} ${flyoutOpen ? "is-flyout-open" : ""}`}><GroupIcon className="relative z-10 size-5" weight={active || flyoutOpen ? "duotone" : "regular"} /></Link>;
      })}</nav>
      : <nav aria-label="Primary navigation" className="sidebar-navigation sidebar-scrollbar-hidden min-h-0 flex-1 overflow-y-auto overflow-x-hidden pb-5 pl-3 pr-0 pt-2">{visibleNavigation.map((group) => {
      const open = openGroup === group.title;
      const GroupIcon = groupIcons[group.title] ?? Wrench;
      return <div key={group.title} className="sidebar-group-block mb-1 mr-3"><button onClick={() => toggle(group.title)} aria-expanded={open} className="sidebar-group flex h-10 w-full items-center justify-between rounded-lg px-3 text-[12px] font-bold"><span className="flex min-w-0 items-center gap-3"><GroupIcon className="size-[18px] shrink-0" weight={activeGroup === group.title ? "duotone" : "regular"} /><span className="truncate">{group.title.toUpperCase()}</span></span>{open ? <CaretDown className="size-3.5 shrink-0" weight="bold" /> : <CaretRight className="size-3.5 shrink-0" weight="bold" />}</button>{open && <div className="sidebar-subnav mb-3 ml-[21px] space-y-1 pl-4">{group.items.map((item) => { const active = pathname === `/dashboard/${item.slug}`; return <Link key={item.slug} href={`/dashboard/${item.slug}`} onClick={close} aria-current={active ? "page" : undefined} className={`sidebar-link relative flex min-h-10 items-center rounded-lg px-3 py-2 text-[14px] font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${active ? "is-active" : ""}`}><span className="relative z-10 min-w-0 flex-1 truncate">{item.label}</span>{item.availability === "planned" && <span className="sidebar-soon relative z-10 text-[10px] font-normal">Soon</span>}</Link>; })}</div>}</div>;
    })}</nav>}
    {collapsed && compactGroup && compactGroupState && <div className={`sidebar-compact-panel ${compactGroupState.closing ? "is-closing" : ""}`} style={{ "--compact-panel-top": `${compactGroupState.top}px` } as CSSProperties} onPointerEnter={cancelCompactClose} onPointerLeave={scheduleCompactClose} onFocusCapture={cancelCompactClose} onBlurCapture={handleCompactBlur}><div className="sidebar-compact-heading"><span>{compactGroup.title}</span><CaretRight className="size-3.5" weight="bold" /></div><div className="sidebar-compact-links sidebar-scrollbar-hidden">{compactGroup.items.map((item) => { const active = pathname === `/dashboard/${item.slug}`; return <Link key={item.slug} href={`/dashboard/${item.slug}`} onClick={() => { setCompactGroupState(null); close?.(); }} aria-current={active ? "page" : undefined} className={`sidebar-compact-link ${active ? "is-active" : ""}`}><span className="min-w-0 flex-1 truncate">{item.label}</span>{item.availability === "planned" && <span className="sidebar-soon text-[10px] font-normal">Soon</span>}</Link>; })}</div></div>}
    {onCollapse && <button type="button" onClick={onCollapse} className="sidebar-collapse-button mx-auto mb-4 flex h-10 items-center justify-center gap-2 rounded-lg" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>{collapsed ? <CaretRight className="size-4" weight="bold" /> : <><CaretLeft className="size-4" weight="bold" /><span>Collapse</span></>}</button>}
  </aside>;
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [tenantOpen, setTenantOpen] = useState(false);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [tenantQuery, setTenantQuery] = useState("");
  const mobileRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const profileButtonRef = useRef<HTMLButtonElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const tenantRef = useRef<HTMLDivElement>(null);

  useEffect(() => { if (status === "unauthenticated") router.replace("/"); else if (session?.authError) signOut({ callbackUrl: "/" }); }, [router, session?.authError, status]);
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
    Promise.all([fetch("/api/organization", { cache: "no-store", signal: controller.signal }), fetch("/api/tenants", { cache: "no-store", signal: controller.signal })]).then(async ([response, tenantResponse]) => {
      const payload = (await response.json()) as { data?: Organization };
      const tenantPayload = (await tenantResponse.json()) as { data?: Tenant[] };
      if (response.ok && payload.data) setOrganization(payload.data);
      else setOrganization(null);
      setTenants(tenantPayload.data ?? []);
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
  useEffect(() => {
    const main = document.getElementById("main-content");
    if (main) main.scrollTop = 0;
  }, [pathname]);
  const results = useMemo(() => deferredQuery ? navigationItems.filter((item) => `${item.label} ${item.category}`.toLowerCase().includes(deferredQuery.toLowerCase())).slice(0, 10) : [], [deferredQuery]);
  const userName = organization?.signedInUser?.name ?? session?.user?.name ?? "Microsoft user";
  const userEmail = organization?.signedInUser?.email ?? session?.user?.email ?? "";
  if (status !== "authenticated") return <LoadingScreen fullScreen />;

  return <div className="dashboard-app h-screen overflow-hidden bg-[var(--app-bg)] text-[var(--text)]">
    <div className="dashboard-frame flex h-full gap-2 p-2"><div className="hidden h-full lg:block"><Sidebar collapsed={sidebarCollapsed} onCollapse={() => setSidebarCollapsed((value) => !value)} /></div>
      {mobileOpen && <div ref={mobileRef} className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation"><button aria-label="Close navigation backdrop" onClick={() => setMobileOpen(false)} className="absolute inset-0 bg-[rgb(0_29_57_/_0.62)] backdrop-blur-[2px]" /><div className="relative h-full shadow-2xl"><button aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="absolute right-3 top-4 z-10 grid size-9 place-items-center rounded-md bg-[var(--surface-muted)]"><X className="size-4" /></button><Sidebar close={() => setMobileOpen(false)} /></div></div>}
      <div className="flex min-w-0 flex-1 flex-col gap-2 overflow-hidden">
        <header className="dashboard-topbar relative z-40 flex h-[74px] shrink-0 items-center gap-2 rounded-[var(--radius-panel)] border border-[var(--border)] px-3 md:gap-3 md:px-6">
          <button aria-label="Open navigation" onClick={() => setMobileOpen(true)} className="grid size-10 shrink-0 place-items-center rounded-md bg-[var(--surface-muted)] transition hover:bg-[var(--surface-strong)] lg:hidden"><List className="size-5" weight="bold" /></button>
          <div className="shrink-0 lg:hidden"><Logo size={44} /></div>
          <div className="relative min-w-0 flex-1"><SearchInput value={query} onChange={setQuery} placeholder="Search or jump to a module" label="Search Cloptyx modules" className="max-w-xl" />{query && <div className="dashboard-popover surface-raised absolute left-0 top-12 z-50 w-full max-w-xl overflow-hidden border border-[var(--border)]">{results.length ? results.map((item) => <button key={item.slug} onClick={() => { setQuery(""); router.push(`/dashboard/${item.slug}`); }} className="flex w-full items-center justify-between px-4 py-3 text-left text-sm transition hover:bg-[var(--surface-muted)]"><span className="font-medium">{item.label}</span><span className="text-xs text-[var(--text-muted)]">{item.category}</span></button>) : <p className="px-4 py-3 text-sm text-[var(--text-muted)]">No matching module</p>}</div>}</div>
          <div ref={tenantRef} className="relative hidden md:block"><button onClick={() => { setTenantOpen((value) => !value); setProfileOpen(false); }} aria-expanded={tenantOpen} className="dashboard-control flex h-10 max-w-64 items-center gap-2 border border-[var(--border)] bg-[var(--surface-raised)] px-3 text-sm font-medium shadow-[var(--shadow-card)]"><span className="size-2 rounded-full bg-[var(--success)]" /><span className="truncate">{organization?.name ?? (tenants.length ? "Select tenant" : "No tenant connected")}</span><CaretDown className={`size-4 shrink-0 text-[var(--text-muted)] transition-transform ${tenantOpen ? "rotate-180" : ""}`} weight="bold" /></button>{tenantOpen && <div className="tenant-menu dashboard-popover surface-raised absolute right-0 top-12 w-[22rem] max-w-[calc(100vw-2rem)] overflow-x-hidden border border-[var(--border)] p-3"><SearchInput value={tenantQuery} onChange={setTenantQuery} placeholder="Search tenants" /><div className="tenant-list app-scrollbar mt-3 max-h-72 w-full space-y-1 overflow-y-auto overflow-x-hidden">{tenants.filter((tenant) => `${tenant.displayName} ${tenant.primaryDomain}`.toLowerCase().includes(tenantQuery.toLowerCase())).map((tenant) => { const selected = organization?.id === tenant.id; return <button key={tenant.id} onClick={async () => { await fetch("/api/tenants", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tenantId: tenant.id }) }); setTenantOpen(false); window.location.reload(); }} aria-current={selected ? "true" : undefined} className={`tenant-option flex w-full min-w-0 items-center gap-3 overflow-hidden rounded-[var(--radius-control)] px-3 py-2.5 text-left transition ${selected ? "is-selected" : ""}`}><span className={`size-2 shrink-0 rounded-full ${tenant.connectionStatus === "CONNECTED" ? "bg-[var(--success)]" : "bg-[var(--text-muted)]"}`} /><span className="min-w-0 flex-1 overflow-hidden"><span className="block truncate text-sm font-semibold">{tenant.displayName}</span><span className="block truncate text-xs text-[var(--text-muted)]">{tenant.primaryDomain ?? "Domain unavailable"}</span></span>{selected ? <span className="flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[var(--accent-text)]"><CheckCircle className="size-4" weight="fill" />Selected</span> : tenant.pinned ? <span className="shrink-0 text-[11px] text-[var(--text-muted)]">Pinned</span> : null}</button>; })}</div>{session?.user?.role !== "ANALYST" && <a href="/api/microsoft/connect" className="mt-3 flex h-10 items-center justify-center rounded-[var(--radius-control)] border border-[var(--border)] text-sm font-semibold text-[var(--accent-text)] transition hover:bg-[var(--surface-muted)]">Connect Microsoft tenant</a>}</div>}</div>
          <button aria-label="Notifications" onClick={() => router.push("/dashboard/notifications")} className="grid size-10 shrink-0 place-items-center rounded-md text-[var(--text-muted)] transition hover:bg-[var(--surface-strong)] hover:text-[var(--accent)]"><Bell className="size-[18px]" weight="duotone" /></button>
          <AnimatedThemeToggler />
          <div ref={profileRef} className="relative"><button ref={profileButtonRef} aria-label="Open profile" aria-expanded={profileOpen} aria-haspopup="menu" onClick={() => { setProfileOpen((value) => !value); setTenantOpen(false); }} className="dashboard-profile grid size-10 place-items-center text-sm font-bold">{userName.charAt(0).toUpperCase()}</button>{profileOpen && <div ref={profileMenuRef} role="menu" className="dashboard-popover surface-raised absolute right-0 top-12 w-64 overflow-hidden border border-[var(--border)]"><div className="px-4 py-4"><p className="text-sm font-semibold text-[var(--text-strong)]">{userName}</p><p className="mt-1 truncate text-xs text-[var(--text-muted)]">{userEmail}</p></div><div className="border-t border-[var(--border)] py-1"><button role="menuitem" onClick={() => { setProfileOpen(false); router.push("/dashboard/tenant-settings"); }} className="flex h-11 w-full items-center gap-3 px-4 text-sm transition hover:bg-[var(--surface-muted)]"><User className="size-4" weight="duotone" />Tenant profile</button><button role="menuitem" onClick={() => { setProfileOpen(false); router.push("/dashboard/settings"); }} className="flex h-11 w-full items-center gap-3 px-4 text-sm transition hover:bg-[var(--surface-muted)]"><Gear className="size-4" weight="duotone" />Account settings</button><button role="menuitem" onClick={async () => { setProfileOpen(false); sessionStorage.clear(); await signOut({ callbackUrl: "/" }); }} className="dashboard-danger-action flex h-11 w-full items-center gap-3 px-4 text-sm transition"><SignOut className="size-4" weight="duotone" />Sign out</button></div></div>}</div>
        </header>
        <main className="app-scrollbar min-h-0 flex-1 overflow-y-auto overflow-x-hidden" id="main-content">{children}</main>
      </div>
    </div>
  </div>;
}

/* eslint-disable @next/next/no-html-link-for-pages, react-hooks/exhaustive-deps */
"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import {
  ArrowClockwise,
  CheckCircle,
  Key,
  MagnifyingGlass,
  Plus,
  Trash,
  UserMinus,
  Warning,
  X,
} from "@phosphor-icons/react/ssr";
import { PasswordFields, passwordRules } from "@/components/auth/PasswordFields";

type Tenant = { id: string; displayName: string; primaryDomain?: string; microsoftTenantId: string; connectionStatus: string; health: string; syncStatus: string; lastSyncAt?: string; grantedScopes: string[] };
type User = { id: string; name: string; email: string; role: string; status: string; tenantScope: string; lastLoginAt?: string; createdAt: string; tenantAccess: Array<{ tenant: { id: string; displayName: string } }> };
type Invitation = { id: string; name: string; email: string; role: string; status: string; expiresAt: string; createdAt: string; invitedBy: { name: string } };
type Audit = { id: string; action: string; targetType: string; createdAt: string; ipAddress?: string; actor?: { name: string; email: string } };

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="surface-panel p-10 text-center text-sm text-[var(--text-muted)]">{children}</div>;
}

function Table({ headers, rows }: { headers: string[]; rows: React.ReactNode[][] }) {
  return <div className="surface-panel overflow-x-auto"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-[var(--surface-muted)] text-xs text-[var(--text-muted)]"><tr>{headers.map((header) => <th key={header} className="px-4 py-3 font-semibold">{header}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={index} className="border-t border-[var(--border)]">{row.map((cell, cellIndex) => <td key={cellIndex} className="px-4 py-3">{cell}</td>)}</tr>)}</tbody></table></div>;
}

export function PlatformWorkspace({ section }: { section: string }) {
  const { data: session } = useSession();
  const isOwner = session?.user.role === "OWNER";
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [audits, setAudits] = useState<Audit[]>([]);
  const [query, setQuery] = useState("");
  const [showInvite, setShowInvite] = useState(false);
  const [passwordUser, setPasswordUser] = useState<User | null>(null);
  const [deleteUser, setDeleteUser] = useState<User | null>(null);
  const [message, setMessage] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    Promise.all([
      fetch("/api/tenants").then((response) => response.json()),
      fetch("/api/platform/users").then((response) => response.json()),
      fetch("/api/invitations").then((response) => response.json()),
      fetch("/api/platform/audit").then((response) => response.json()),
    ]).then(([tenantResult, userResult, invitationResult, auditResult]) => {
      setTenants(tenantResult.data ?? []);
      setUsers(userResult.data ?? []);
      setInvitations(invitationResult.data ?? []);
      setAudits(auditResult.data ?? []);
    });
  }, [version]);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(""), 2000);
    return () => window.clearTimeout(timer);
  }, [message]);

  const match = (value: string) => value.toLowerCase().includes(query.toLowerCase());
  const toolbar = <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><label className="relative block max-w-md flex-1"><MagnifyingGlass className="absolute left-3 top-3 size-4 text-[var(--text-muted)]" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search records" className="h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] pl-10 pr-3 text-sm outline-none focus:border-[var(--accent)]" /></label><div className="flex gap-2">{["user-management", "invitation-history"].includes(section) && <button onClick={() => setShowInvite(true)} className="flex h-10 items-center gap-2 rounded-md bg-[var(--accent)] px-4 text-sm font-semibold text-white"><Plus />Invite user</button>}<button onClick={() => setVersion(Date.now())} aria-label="Refresh" className="grid size-10 place-items-center rounded-md border border-[var(--border)]"><ArrowClockwise /></button></div></div>;

  const content = useMemo(() => {
    if (section === "tenant-management") return tenants.length ? <Table headers={["Tenant", "Primary domain", "Tenant ID", "Connection", "Health", "Sync", "Last sync", "Permissions", "Action"]} rows={tenants.filter((item) => match(`${item.displayName} ${item.primaryDomain}`)).map((item) => [<span key="name" className="font-semibold">{item.displayName}</span>, item.primaryDomain ?? "Unavailable", <span key="id" className="font-mono text-xs">{item.microsoftTenantId}</span>, item.connectionStatus.replaceAll("_", " "), item.health, item.syncStatus, item.lastSyncAt ? new Date(item.lastSyncAt).toLocaleString() : "Not synced", `${item.grantedScopes.length} granted`, <a key="reconnect" href="/api/microsoft/connect" className="font-semibold text-[var(--accent)]">Reconnect</a>])} /> : <Empty>No tenants connected. Use Connect tenant to begin.</Empty>;
    if (section === "user-management") return users.length ? <Table headers={["User", "Email", "Role", "Tenant scope", "Status", "Last login", "Created", "Actions"]} rows={users.filter((item) => match(`${item.name} ${item.email} ${item.role}`)).map((item) => [
      <span key="name" className="font-semibold">{item.name}</span>,
      item.email,
      item.role.replace("_", " "),
      item.tenantScope === "ALL" ? "All tenants" : item.tenantAccess.map((access) => access.tenant.displayName).join(", ") || "None",
      item.status,
      item.lastLoginAt ? new Date(item.lastLoginAt).toLocaleString() : "Never",
      new Date(item.createdAt).toLocaleDateString(),
      item.role === "OWNER" ? <span key="protected" className="text-xs font-semibold text-[var(--text-muted)]">Protected owner</span> : <div key="actions" className="flex flex-wrap items-center gap-3">
        <button onClick={async () => { await fetch("/api/platform/users", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id, status: item.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED" }) }); setVersion(Date.now()); }} className="flex items-center gap-1 text-xs font-semibold text-amber-600"><UserMinus />{item.status === "SUSPENDED" ? "Activate" : "Suspend"}</button>
        {isOwner && <button onClick={() => setPasswordUser(item)} className="flex items-center gap-1 text-xs font-semibold text-[var(--accent)]"><Key />Password</button>}
        {isOwner && <button onClick={() => setDeleteUser(item)} className="flex items-center gap-1 text-xs font-semibold text-red-500"><Trash />Delete</button>}
      </div>,
    ])} /> : <Empty>No users found.</Empty>;
    if (section === "invitation-history") return invitations.length ? <Table headers={["Name", "Email", "Role", "Status", "Invited by", "Created", "Expires"]} rows={invitations.filter((item) => match(`${item.name} ${item.email}`)).map((item) => [item.name, item.email, item.role.replace("_", " "), item.status, item.invitedBy.name, new Date(item.createdAt).toLocaleString(), new Date(item.expiresAt).toLocaleString()])} /> : <Empty>No invitations have been sent.</Empty>;
    return audits.length ? <Table headers={["Time", "Actor", "Action", "Target", "IP address"]} rows={audits.filter((item) => match(`${item.action} ${item.actor?.email}`)).map((item) => [new Date(item.createdAt).toLocaleString(), item.actor?.name ?? "System", item.action, item.targetType, item.ipAddress ?? "Unavailable"])} /> : <Empty>No platform audit events recorded.</Empty>;
  }, [audits, invitations, isOwner, query, section, tenants, users]);

  const summary = section === "user-management"
    ? [
        ["Active users", users.filter((user) => user.status === "ACTIVE").length],
        ["Administrators", users.filter((user) => ["OWNER", "SUPER_ADMIN", "ADMIN"].includes(user.role) && user.status === "ACTIVE").length],
        ["Analysts", users.filter((user) => user.role === "ANALYST" && user.status === "ACTIVE").length],
      ]
    : section === "tenant-management"
      ? [
          ["Connected tenants", tenants.filter((tenant) => tenant.connectionStatus === "CONNECTED").length],
          ["Needs attention", tenants.filter((tenant) => tenant.connectionStatus === "NEEDS_ATTENTION").length],
          ["Total tenants", tenants.length],
        ]
      : [
          ["Active users", users.filter((user) => user.status === "ACTIVE").length],
          ["Pending invitations", invitations.filter((invitation) => invitation.status === "PENDING").length],
          ["Connected tenants", tenants.length],
        ];

  return <div className="space-y-5">
    {toolbar}
    <div className="grid gap-3 sm:grid-cols-3">{summary.map(([label, value]) => <div key={label} className="surface-panel p-4"><p className="text-xs text-[var(--text-muted)]">{label}</p><p className="mt-2 text-2xl font-semibold">{value}</p></div>)}</div>
    {content}
    {showInvite && <InviteDialog tenants={tenants} close={() => setShowInvite(false)} complete={(text) => { setMessage(text); setShowInvite(false); setVersion(Date.now()); }} />}
    {passwordUser && <PasswordDialog user={passwordUser} close={() => setPasswordUser(null)} complete={() => { setPasswordUser(null); setMessage("Password changed and existing sessions revoked"); setVersion(Date.now()); }} />}
    {deleteUser && <DeleteDialog user={deleteUser} close={() => setDeleteUser(null)} complete={() => { setDeleteUser(null); setMessage("User account deleted"); setVersion(Date.now()); }} />}
    {message && <div role="status" className="invite-success-toast pointer-events-none fixed inset-0 z-[100] grid place-items-center"><div className="flex min-w-64 flex-col items-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-8 py-6 text-center shadow-2xl"><CheckCircle className="invite-success-check size-12 text-[var(--success)]" weight="fill" /><p className="text-sm font-semibold text-[var(--text-strong)]">{message}</p></div></div>}
  </div>;
}

function DialogFrame({ title, description, close, children }: { title: string; description: string; close: () => void; children: React.ReactNode }) {
  return <div className="fixed inset-0 z-[90] grid place-items-center bg-slate-950/65 p-4 backdrop-blur-sm"><section role="dialog" aria-modal="true" aria-labelledby="user-dialog-title" className="surface-raised w-full max-w-lg border border-[var(--border)] p-6 shadow-2xl"><div className="flex items-start justify-between gap-4"><div><h2 id="user-dialog-title" className="text-xl font-semibold text-[var(--text-strong)]">{title}</h2><p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">{description}</p></div><button type="button" onClick={close} aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-md border border-[var(--border)]"><X /></button></div>{children}</section></div>;
}

function PasswordDialog({ user, close, complete }: { user: User; close: () => void; complete: () => void }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const valid = passwordRules.every((rule) => rule.test(password)) && password === confirm;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!valid) return;
    setLoading(true);
    setError("");
    const response = await fetch(`/api/platform/users/${encodeURIComponent(user.id)}/password`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
    const payload = await response.json();
    if (!response.ok) { setError(payload.error ?? "Password could not be changed"); setLoading(false); return; }
    complete();
  }

  return <DialogFrame title={`Change password for ${user.name}`} description="Only the organization owner can perform this action. The user’s existing sessions will be revoked immediately." close={close}><form onSubmit={submit} className="mt-5 space-y-4"><PasswordFields password={password} confirm={confirm} setPassword={setPassword} setConfirm={setConfirm} />{error && <p role="alert" className="text-sm text-red-500">{error}</p>}<button disabled={!valid || loading} className="h-11 w-full rounded-md bg-[var(--accent)] font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">{loading ? "Changing password..." : "Change password"}</button></form></DialogFrame>;
}

function DeleteDialog({ user, close, complete }: { user: User; close: () => void; complete: () => void }) {
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const ready = confirmation === user.email;

  async function remove() {
    if (!ready) return;
    setLoading(true);
    const response = await fetch("/api/platform/users", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: user.id }) });
    const payload = await response.json();
    if (!response.ok) { setError(payload.error ?? "User could not be deleted"); setLoading(false); return; }
    complete();
  }

  return <DialogFrame title="Delete user account" description="This permanently removes the account, tenant assignments, active sessions, and associated platform records. This action cannot be undone." close={close}><div className="mt-5 rounded-md border border-red-500/35 bg-red-500/10 p-4"><div className="flex gap-3"><Warning className="mt-0.5 size-5 shrink-0 text-red-500" weight="fill" /><p className="text-sm leading-6">To confirm deletion of <strong>{user.name}</strong>, enter <strong>{user.email}</strong> below.</p></div></div><label className="mt-4 block"><span className="mb-2 block text-xs font-semibold text-[var(--text-muted)]">User email</span><input value={confirmation} onChange={(event) => setConfirmation(event.target.value)} autoComplete="off" className="h-11 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 outline-none focus:border-red-500" /></label>{error && <p role="alert" className="mt-3 text-sm text-red-500">{error}</p>}<div className="mt-5 flex justify-end gap-2"><button type="button" onClick={close} className="h-10 rounded-md border border-[var(--border)] px-4 text-sm font-semibold">Cancel</button><button type="button" onClick={remove} disabled={!ready || loading} className="h-10 rounded-md bg-red-600 px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">{loading ? "Deleting..." : "Delete account"}</button></div></DialogFrame>;
}

function InviteDialog({ tenants, close, complete }: { tenants: Tenant[]; close: () => void; complete: (message: string) => void }) {
  const [form, setForm] = useState({ email: "", role: "ANALYST", tenantScope: "SPECIFIC", tenantIds: [] as string[] });
  const [error, setError] = useState("");
  async function submit(event: FormEvent) { event.preventDefault(); const response = await fetch("/api/invitations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) }); const payload = await response.json(); if (!response.ok) return setError(payload.error ?? "Invitation failed"); complete(payload.data?.developmentCode ? `Invitation created. Development code: ${payload.data.developmentCode}` : "Invitation sent"); }
  return <div className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/55 p-4 backdrop-blur-sm"><form onSubmit={submit} className="surface-raised max-h-[90vh] w-full max-w-xl overflow-y-auto p-6"><div className="flex items-center justify-between"><h2 className="text-xl font-semibold">Invite user</h2><button type="button" onClick={close} className="text-sm text-[var(--text-muted)]">Close</button></div><div className="mt-6 grid gap-4 sm:grid-cols-2"><label className="sm:col-span-2"><span className="mb-2 block text-xs font-medium text-[var(--text-muted)]">Email address</span><input required type="email" autoComplete="email" placeholder="name@company.com" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="h-11 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3" /></label><p className="sm:col-span-2 text-xs text-[var(--text-muted)]">Cloptyx uses the connected Microsoft directory display name when this address is available. The invitation expires exactly seven days after it is sent.</p><select aria-label="Role" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })} className="h-11 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3"><option value="ANALYST">Analyst</option><option value="ADMIN">Admin</option><option value="SUPER_ADMIN">Super Admin</option></select><select aria-label="Tenant access" value={form.tenantScope} onChange={(event) => setForm({ ...form, tenantScope: event.target.value })} className="h-11 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3"><option value="SPECIFIC">Specific tenants</option><option value="ALL">All tenants</option></select></div>{form.tenantScope === "SPECIFIC" && <fieldset className="mt-5"><legend className="text-sm font-semibold">Assigned tenants</legend><div className="mt-2 grid gap-2 sm:grid-cols-2">{tenants.map((tenant) => <label key={tenant.id} className="flex items-center gap-2 rounded-md border border-[var(--border)] p-3 text-sm"><input type="checkbox" checked={form.tenantIds.includes(tenant.id)} onChange={(event) => setForm({ ...form, tenantIds: event.target.checked ? [...form.tenantIds, tenant.id] : form.tenantIds.filter((id) => id !== tenant.id) })} />{tenant.displayName}</label>)}</div></fieldset>}{error && <p className="mt-4 text-sm text-red-500">{error}</p>}<button className="mt-6 h-11 w-full rounded-md bg-[var(--accent)] font-semibold text-white">Send invitation</button></form></div>;
}

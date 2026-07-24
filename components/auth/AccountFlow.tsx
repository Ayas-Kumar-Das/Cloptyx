"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { Key } from "@phosphor-icons/react/ssr";
import { Logo } from "@/components/brand/Logo";
import { PasswordFields, passwordRules } from "@/components/auth/PasswordFields";
import { InteractiveGridPattern } from "@/components/ui/interactive-grid-pattern";

function Frame({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return <main className="auth-scene invite-scene relative grid min-h-[100dvh] place-items-center overflow-y-auto px-4 py-4"><InteractiveGridPattern width={52} height={52} squares={[38, 24]} className="invite-grid-pattern pointer-events-auto" squaresClassName="invite-grid-square" /><section className="auth-glass-panel invite-auth-panel relative z-10 w-full"><div className="flex items-center gap-3"><Logo size={60} /><div><p className="invite-brand-name text-2xl text-white">Cloptyx</p><p className="text-xs text-[var(--brand-aqua)]">Secure account access</p></div></div><h1 className="mt-4 text-2xl font-semibold text-white">{title}</h1><p className="mt-1.5 text-sm leading-5 text-[var(--brand-aqua)]">{description}</p>{children}</section></main>;
}

export function InviteAcceptance({ invitationId, initialCode }: { invitationId: string; initialCode: string }) {
  const router = useRouter();
  const [form, setForm] = useState({ invitationId, code: initialCode.replace(/\D/g, "").slice(0, 6), password: "", confirmPassword: "" }); const [message, setMessage] = useState(""); const [loading, setLoading] = useState(false);
  const ready = Boolean(form.invitationId) && /^\d{6}$/.test(form.code) && passwordRules.every((rule) => rule.test(form.password)) && form.password === form.confirmPassword;
  async function submit(event: FormEvent) { event.preventDefault(); if (!passwordRules.every((rule) => rule.test(form.password)) || form.password !== form.confirmPassword) return setMessage("Complete every password requirement."); setLoading(true); const response = await fetch("/api/invitations/accept", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) }); const payload = await response.json(); if (!response.ok) { setLoading(false); return setMessage(payload.error ?? "Invitation could not be accepted"); } router.replace("/"); }
  return <Frame title="Accept invitation" description="Create your password to activate the account linked to this secure invitation."><form onSubmit={submit} className="invite-acceptance-form mt-4 space-y-2.5"><label className="block"><span className="mb-1.5 block text-sm font-medium text-white">Invitation code</span><span className="relative block"><Key className="absolute left-4 top-3 size-5 text-[var(--brand-aqua)]" /><input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.replace(/\D/g, "") })} className="h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] pl-12 pr-4 font-mono tracking-[0.3em] text-white outline-none focus:border-[var(--brand-sky)]" /></span></label>{!invitationId && <p role="alert" className="rounded-lg border border-red-400/40 bg-red-500/10 p-2.5 text-sm text-red-200">Open the secure Join Workspace link from your invitation email.</p>}<PasswordFields password={form.password} confirm={form.confirmPassword} setPassword={(password) => setForm({ ...form, password })} setConfirm={(confirmPassword) => setForm({ ...form, confirmPassword })} />{message && <p role="alert" className="text-sm text-red-300">{message}</p>}<button disabled={loading || !ready} className="auth-primary-button invite-activate-button">{loading ? "Activating..." : "Activate My Account"}</button></form></Frame>;
}

export function ForgotPassword() {
  const [email, setEmail] = useState(""); const [message, setMessage] = useState("");
  async function submit(event: FormEvent) { event.preventDefault(); const response = await fetch("/api/password/forgot", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) }); const payload = await response.json(); setMessage(payload.data?.message ?? "If the account exists, a reset link has been sent."); }
  return <Frame title="Reset password" description="Enter your account email. We will send a secure, one-hour reset link."><form onSubmit={submit} className="mt-7 space-y-4"><input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="h-12 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-4 outline-none focus:border-[var(--accent)]" placeholder="name@company.com" /><button className="h-12 w-full rounded-lg bg-[var(--accent)] font-semibold text-white">Send reset link</button>{message && <p className="text-sm text-[var(--success)]">{message}</p>}<Link href="/" className="block text-center text-sm text-[var(--accent)]">Back to sign in</Link></form></Frame>;
}

export function ResetPassword({ token }: { token: string }) {
  const [password, setPassword] = useState(""); const [confirm, setConfirm] = useState(""); const [message, setMessage] = useState(""); const [done, setDone] = useState(false);
  async function submit(event: FormEvent) { event.preventDefault(); const response = await fetch("/api/password/reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password, confirmPassword: confirm }) }); const payload = await response.json(); if (!response.ok) return setMessage(payload.error ?? "Password could not be reset"); setDone(true); }
  return <Frame title={done ? "Password updated" : "Choose a new password"} description={done ? "Your previous sessions have been signed out." : "Use a strong password that you do not use elsewhere."}>{done ? <Link href="/" className="mt-8 flex h-12 items-center justify-center rounded-lg bg-[var(--accent)] font-semibold text-white">Sign in</Link> : <form onSubmit={submit} className="mt-7 space-y-4"><PasswordFields password={password} confirm={confirm} setPassword={setPassword} setConfirm={setConfirm} />{message && <p className="text-sm text-red-500">{message}</p>}<button className="h-12 w-full rounded-lg bg-[var(--accent)] font-semibold text-white">Update password</button></form>}</Frame>;
}

"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { ArrowRight, CheckCircle, DeviceMobile, Eye, EyeSlash, Fingerprint, LockKey, MagnifyingGlass, Moon, ShieldCheck, Sun, UsersThree } from "@phosphor-icons/react/ssr";
import { FormEvent, useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { useTheme } from "@/components/theme/ThemeProvider";

const capabilities = [{ title: "Assess posture", icon: MagnifyingGlass }, { title: "Reduce risk", icon: ShieldCheck }, { title: "Manage devices", icon: DeviceMobile }, { title: "Strengthen identity", icon: UsersThree }];
const workspaceCoverage = ["Identity and access", "Security posture", "Intune and devices", "Applications and governance"];

function MicrosoftLogo() {
  return <span className="grid size-[18px] grid-cols-2 gap-0.5" aria-hidden="true"><span className="bg-[#f25022]" /><span className="bg-[#7fba00]" /><span className="bg-[#00a4ef]" /><span className="bg-[#ffb900]" /></span>;
}

export function LoginScreen() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const { resolvedTheme, toggleTheme } = useTheme();

  useEffect(() => {
    setRememberMe(localStorage.getItem("cloptyx-remember-me") === "true");
    const error = new URLSearchParams(window.location.search).get("error");
    if (error) setMessage(error === "CredentialsSignin" ? "Email or password is incorrect." : "Sign-in failed. Please try again.");
  }, []);

  async function login(event: FormEvent) {
    event.preventDefault(); setLoading(true); setMessage("");
    localStorage.setItem("cloptyx-remember-me", String(rememberMe));
    const result = await signIn("credentials", { email, password, rememberMe: String(rememberMe), redirect: false, callbackUrl: "/dashboard/overview" });
    if (result?.ok) window.location.assign(result.url ?? "/dashboard/overview");
    else { setMessage(result?.error === "TooManyAttempts" ? "Too many attempts. Try again in 15 minutes." : "Email or password is incorrect."); setLoading(false); }
  }

  async function microsoftLogin() {
    setLoading(true); setMessage("");
    const response = await fetch("/api/auth/microsoft-status", { cache: "no-store" });
    const status = await response.json() as { configured?: boolean };
    if (!status.configured) { setMessage("Microsoft tenant sign-in is not configured."); setLoading(false); return; }
    await signIn("azure-ad", { callbackUrl: "/dashboard/overview" }, { prompt: "login" });
  }

  return <main className="auth-scene content-enter relative min-h-[100dvh] w-full overflow-x-hidden text-[var(--text)]">
    <div className="auth-grid pointer-events-none absolute inset-0" />
    <button onClick={toggleTheme} aria-label={`Use ${resolvedTheme === "dark" ? "light" : "dark"} theme`} className="absolute right-5 top-5 z-30 grid size-11 place-items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] shadow-lg backdrop-blur-2xl transition hover:border-[var(--accent)] hover:text-[var(--accent)]">{resolvedTheme === "dark" ? <Sun className="size-5" weight="duotone" /> : <Moon className="size-5" weight="duotone" />}</button>
    <div className="relative mx-auto grid min-h-[100dvh] max-w-[1680px] lg:grid-cols-[minmax(0,1.15fr)_minmax(430px,0.85fr)]">
      <section className="relative order-2 flex min-h-[640px] flex-col justify-center overflow-hidden px-6 py-16 sm:px-10 lg:order-1 lg:px-16 xl:px-24"><div className="auth-rings pointer-events-none absolute left-1/2 top-[42%] size-[540px] -translate-x-1/2 -translate-y-1/2" /><div className="relative z-10 max-w-5xl"><div className="auth-logo-stage brand-float mx-auto grid size-52 place-items-center sm:size-60 lg:mx-0"><Logo size={190} prominent /></div><div className="mt-7 text-center lg:text-left"><p className="text-4xl font-semibold text-[var(--text-strong)] sm:text-5xl">Cloptyx</p><p className="mt-3 font-mono text-[11px] text-[var(--cyan)]">MICROSOFT 365 TENANT INTELLIGENCE</p></div><h1 className="mx-auto mt-8 max-w-5xl text-balance text-center text-4xl font-semibold leading-[1.03] text-[var(--text-strong)] sm:text-5xl lg:mx-0 lg:text-left xl:text-6xl">See the signal. Secure the tenant.</h1><p className="mx-auto mt-5 max-w-2xl text-pretty text-center text-base leading-7 text-[var(--text-muted)] lg:mx-0 lg:text-left sm:text-lg">Live Microsoft 365 security, identity, device, governance, and compliance intelligence in one operational workspace.</p><div className="mx-auto mt-9 grid max-w-3xl grid-cols-2 gap-3 lg:mx-0 sm:grid-cols-4">{capabilities.map((item, index) => <div key={item.title} className="auth-capability group relative overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 backdrop-blur-xl transition hover:-translate-y-1 hover:border-[var(--accent)]"><span className="absolute inset-x-0 top-0 h-0.5" style={{ background: ["var(--accent)", "var(--cyan)", "var(--violet)", "var(--success)"][index] }} /><item.icon className="size-5 text-[var(--accent)]" weight="duotone" /><p className="mt-5 text-sm font-semibold text-[var(--text-strong)]">{item.title}</p></div>)}</div></div></section>
      <section className="relative order-1 flex flex-col items-center px-5 pb-10 pt-20 sm:px-10 lg:order-2 lg:justify-center lg:px-14 lg:py-20"><div className="mb-6 grid place-items-center lg:hidden"><div className="auth-logo-stage brand-float grid size-32 place-items-center"><Logo size={92} prominent /></div><p className="mt-5 text-2xl font-semibold">Cloptyx</p></div><div className="auth-login-panel glass-edge w-full overflow-hidden rounded-lg p-6 sm:p-10"><div className="flex items-center justify-between"><div className="flex size-12 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]"><LockKey className="size-6" weight="duotone" /></div><Fingerprint className="size-8 text-[var(--cyan)]" weight="duotone" /></div><h2 className="mt-8 text-3xl font-semibold text-[var(--text-strong)] sm:text-4xl">Welcome</h2><p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">Sign in with Cloptyx user credentials, or connect an authorized Microsoft tenant below.</p>
        <form onSubmit={login} className="mt-7 space-y-4"><label className="block"><span className="mb-2 block text-xs font-semibold text-[var(--text-strong)]">Email</span><input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="h-12 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-4 text-sm outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]" /></label><label className="block"><span className="mb-2 block text-xs font-semibold text-[var(--text-strong)]">Password</span><span className="relative block"><input type={showPassword ? "text" : "password"} autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className="h-12 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-4 pr-12 text-sm outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]" /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-0 top-0 grid size-12 place-items-center text-[var(--text-muted)]">{showPassword ? <EyeSlash className="size-5" /> : <Eye className="size-5" />}</button></span></label><div className="flex items-center justify-between gap-4"><label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-muted)]"><input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} className="size-4 accent-[var(--accent)]" />Remember me</label><Link href="/forgot-password" className="text-xs font-semibold text-[var(--accent)] hover:underline">Forgot password?</Link></div><button disabled={loading} className="group flex h-12 w-full items-center justify-center gap-3 rounded-lg bg-[var(--accent-strong)] px-4 text-sm font-semibold text-white shadow-[0_18px_45px_rgb(8_126_234_/_0.26)] transition hover:-translate-y-0.5 hover:bg-[var(--accent)] disabled:cursor-wait disabled:opacity-60"><span>{loading ? "Signing in..." : "Sign in"}</span><ArrowRight className="size-4 transition-transform group-hover:translate-x-1" weight="bold" /></button></form>
        <div className="my-5 flex items-center gap-3"><span className="h-px flex-1 bg-[var(--border)]" /><span className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">or connect a tenant</span><span className="h-px flex-1 bg-[var(--border)]" /></div><button type="button" onClick={microsoftLogin} disabled={loading} className="flex h-12 w-full items-center justify-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-sm font-semibold text-[var(--text-strong)] transition hover:border-[var(--accent)] hover:bg-[var(--surface-muted)] disabled:opacity-60"><MicrosoftLogo />Sign in with Microsoft tenant</button>{message && <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50/80 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200">{message}</p>}<div className="mt-6 hidden space-y-2 sm:block">{workspaceCoverage.map((item) => <div key={item} className="flex items-center justify-between border-b border-[var(--border)] py-2 text-xs text-[var(--text-muted)]"><span>{item}</span><CheckCircle className="size-4 text-[var(--success)]" weight="fill" /></div>)}</div><p className="mt-6 text-center text-xs text-[var(--text-muted)]">Cloptyx accounts are created by invitation only.</p></div></section>
    </div>
  </main>;
}

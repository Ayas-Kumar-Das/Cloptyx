"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { ArrowRight, CheckCircle, DeviceMobile, Fingerprint, LockKey, MagnifyingGlass, Moon, ShieldCheck, Sun, UsersThree } from "@phosphor-icons/react/ssr";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { useTheme } from "@/components/theme/ThemeProvider";

function MicrosoftLogo() {
  return <span className="grid size-[18px] grid-cols-2 gap-0.5" aria-hidden="true"><span className="bg-[#f25022]" /><span className="bg-[#7fba00]" /><span className="bg-[#00a4ef]" /><span className="bg-[#ffb900]" /></span>;
}

const capabilities = [
  { title: "Assess posture", icon: MagnifyingGlass },
  { title: "Reduce risk", icon: ShieldCheck },
  { title: "Manage devices", icon: DeviceMobile },
  { title: "Strengthen identity", icon: UsersThree },
];

const workspaceCoverage = ["Identity and access", "Security posture", "Intune and devices", "Applications and governance"];

export function LoginScreen() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const { resolvedTheme, toggleTheme } = useTheme();

  useEffect(() => {
    setRememberMe(localStorage.getItem("cloptyx-remember-me") === "true");
    const error = new URLSearchParams(window.location.search).get("error");
    if (!error) return;
    const messages: Record<string, string> = {
      AccessDenied: "Permission denied. Ask an administrator to approve access, then try again.",
      Configuration: "Sign-in is temporarily unavailable. Contact Cloptyx support if the issue continues.",
      OAuthSignin: "Microsoft sign-in is temporarily unavailable. Please try again.",
      OAuthCallback: "Microsoft could not complete sign-in. Please try again.",
      OAuthAccountNotLinked: "Sign-in failed. Use the Microsoft account originally connected to this profile.",
    };
    setMessage(messages[error] ?? "Sign-in failed. Please try again.");
  }, []);

  async function login() {
    setLoading(true);
    setMessage("");
    try {
      const response = await fetch("/api/auth/microsoft-status", { cache: "no-store" });
      const status = (await response.json()) as { configured: boolean; missing: Record<string, boolean> };
      if (!status.configured) {
        const missing = Object.entries(status.missing).filter(([, value]) => value).map(([key]) => key).join(", ");
        setMessage(`Microsoft authentication is not configured: ${missing}.`);
        return;
      }
      if (rememberMe) localStorage.setItem("cloptyx-remember-me", "true");
      else localStorage.removeItem("cloptyx-remember-me");
      await signIn(
        "azure-ad",
        { callbackUrl: "/dashboard/overview" },
        rememberMe ? undefined : { prompt: "login", max_age: "0" },
      );
    } catch {
      setMessage("Microsoft sign-in is temporarily unavailable. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return <main className="auth-scene content-enter relative min-h-[100dvh] w-full max-w-full overflow-x-hidden text-[var(--text)]">
    <div className="auth-grid pointer-events-none absolute inset-0" />
    <button onClick={toggleTheme} aria-label={`Use ${resolvedTheme === "dark" ? "light" : "dark"} theme`} className="absolute right-5 top-5 z-30 grid size-11 place-items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] shadow-lg backdrop-blur-2xl transition duration-300 hover:-translate-y-0.5 hover:border-[var(--accent)] hover:text-[var(--accent)]">
      {resolvedTheme === "dark" ? <Sun className="size-5" weight="duotone" /> : <Moon className="size-5" weight="duotone" />}
    </button>

    <div className="relative mx-auto grid min-h-[100dvh] max-w-[1680px] lg:grid-cols-[minmax(0,1.15fr)_minmax(430px,0.85fr)]">
      <section className="relative order-2 flex min-h-[640px] flex-col justify-center overflow-hidden px-6 py-16 sm:px-10 lg:order-1 lg:px-16 lg:py-20 xl:px-24">
        <div className="auth-rings pointer-events-none absolute left-1/2 top-[42%] size-[540px] -translate-x-1/2 -translate-y-1/2" />
        <div className="relative z-10 max-w-5xl">
          <div className="auth-logo-stage brand-float mx-auto grid size-52 place-items-center sm:size-60 lg:mx-0"><Logo size={190} prominent /></div>
          <div className="mt-7 text-center lg:text-left"><p className="text-4xl font-semibold leading-none text-[var(--text-strong)] sm:text-5xl">Cloptyx</p><p className="mt-3 font-mono text-[11px] text-[var(--cyan)]">MICROSOFT 365 TENANT INTELLIGENCE</p></div>
          <h1 className="mx-auto mt-8 max-w-5xl text-balance text-center text-4xl font-semibold leading-[1.03] text-[var(--text-strong)] sm:text-5xl lg:mx-0 lg:text-left xl:text-6xl">See the signal. Secure the tenant.</h1>
          <p className="mx-auto mt-5 max-w-2xl text-pretty text-center text-base leading-7 text-[var(--text-muted)] lg:mx-0 lg:text-left sm:text-lg">Live Microsoft 365 security, identity, device, governance, and compliance intelligence in one operational workspace.</p>

          <div className="mx-auto mt-9 grid max-w-3xl grid-flow-dense grid-cols-2 gap-3 lg:mx-0 sm:grid-cols-4">
            {capabilities.map((item, index) => <div key={item.title} className="auth-capability group relative overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 backdrop-blur-xl transition duration-500 hover:-translate-y-1 hover:border-[var(--accent)]"><span className="absolute inset-x-0 top-0 h-0.5" style={{ background: ["var(--accent)", "var(--cyan)", "var(--violet)", "var(--success)"][index] }} /><item.icon className="size-5 text-[var(--accent)] transition-transform duration-500 group-hover:scale-110" weight="duotone" /><p className="mt-5 text-sm font-semibold text-[var(--text-strong)]">{item.title}</p></div>)}
          </div>
        </div>
      </section>

      <section className="relative order-1 flex flex-col items-center px-5 pb-10 pt-20 sm:px-10 lg:order-2 lg:justify-center lg:px-14 lg:py-20">
        <div className="mb-6 grid place-items-center lg:hidden"><div className="auth-logo-stage brand-float grid size-32 place-items-center"><Logo size={92} prominent /></div><p className="mt-5 text-2xl font-semibold text-[var(--text-strong)]">Cloptyx</p></div>
        <div className="auth-login-panel glass-edge w-full overflow-hidden rounded-lg p-6 sm:p-10">
          <div className="flex items-center justify-between"><div className="flex size-12 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]"><LockKey className="size-6" weight="duotone" /></div><Fingerprint className="size-8 text-[var(--cyan)]" weight="duotone" /></div>
          <h2 className="mt-8 text-3xl font-semibold text-[var(--text-strong)] sm:text-4xl">Welcome</h2>
          <p className="mt-3 max-w-md text-sm leading-6 text-[var(--text-muted)]">Connect your Microsoft organizational account to open its authorized tenant workspace.</p>

          <div className="mt-7 hidden space-y-2 sm:block" aria-label="Workspace coverage">{workspaceCoverage.map((item) => <div key={item} className="flex items-center justify-between border-b border-[var(--border)] py-2.5 text-sm text-[var(--text)]"><span>{item}</span><CheckCircle className="size-4 text-[var(--success)]" weight="fill" /></div>)}</div>

          <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)]/70 p-4 transition hover:border-[var(--border-strong)]">
            <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} className="mt-0.5 size-4 shrink-0 accent-[var(--accent)]" />
            <span><span className="block text-sm font-medium text-[var(--text-strong)]">Remember this browser</span><span className="mt-1 block text-xs leading-5 text-[var(--text-muted)]">Reuse the existing Microsoft organizational session on this device.</span></span>
          </label>

          <button onClick={login} disabled={loading} className="group mt-4 flex h-12 w-full items-center justify-center gap-3 rounded-lg bg-[var(--accent-strong)] px-4 text-sm font-semibold text-white shadow-[0_18px_45px_rgb(8_126_234_/_0.26)] transition duration-300 hover:-translate-y-0.5 hover:bg-[var(--accent)] hover:shadow-[0_22px_55px_rgb(8_126_234_/_0.34)] disabled:cursor-wait disabled:opacity-60">
            <MicrosoftLogo /><span>{loading ? "Opening Microsoft..." : "Continue with Microsoft"}</span><ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" weight="bold" />
          </button>
          {message && <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50/80 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200">{message}</p>}

          <nav aria-label="Legal and support" className="mt-7 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-[var(--text-muted)]">
            <Link href="/privacy" className="transition hover:text-[var(--accent)]">Privacy</Link><Link href="/terms" className="transition hover:text-[var(--accent)]">Terms</Link><Link href="/support" className="transition hover:text-[var(--accent)]">Support</Link>
          </nav>
        </div>
      </section>
    </div>
  </main>;
}

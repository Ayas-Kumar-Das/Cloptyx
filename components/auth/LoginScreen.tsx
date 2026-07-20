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

  return <main className="content-enter relative min-h-[100dvh] w-full max-w-full overflow-x-hidden bg-[var(--app-bg)] text-[var(--text)]">
    <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-[var(--accent)]" />
    <button onClick={toggleTheme} aria-label={`Use ${resolvedTheme === "dark" ? "light" : "dark"} theme`} className="absolute right-5 top-5 z-20 grid size-10 place-items-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] shadow-sm backdrop-blur-xl transition hover:border-[var(--border-strong)] hover:text-[var(--accent)]">
      {resolvedTheme === "dark" ? <Sun className="size-[18px]" weight="duotone" /> : <Moon className="size-[18px]" weight="duotone" />}
    </button>

    <div className="mx-auto grid min-h-[100dvh] max-w-[1540px] lg:grid-cols-[minmax(0,1.2fr)_minmax(400px,0.8fr)]">
      <section className="relative flex min-h-[620px] flex-col justify-center overflow-hidden px-6 py-20 sm:px-10 lg:px-16 xl:px-24">
        <div className="absolute inset-y-[12%] right-0 hidden w-px bg-[var(--border)] lg:block" />
        <div className="max-w-3xl">
          <div className="flex items-center gap-4"><div className="brand-float w-fit"><Logo size={104} /></div><div><p className="text-3xl font-semibold leading-none text-[var(--text-strong)] sm:text-4xl">Cloptyx</p><p className="mt-2 font-mono text-[11px] text-[var(--text-muted)]">MICROSOFT 365 CONTROL PLANE</p></div></div>
          <h1 className="mt-10 max-w-3xl text-balance text-4xl font-semibold leading-[1.02] text-[var(--text-strong)] sm:text-5xl xl:text-6xl">Know what is exposed. Act on what matters.</h1>
          <p className="mt-6 max-w-2xl text-pretty text-base leading-7 text-[var(--text-muted)] sm:text-lg">A single operational workspace for Microsoft 365 security, identity, devices, governance, and compliance evidence.</p>

          <div className="mt-12 grid grid-flow-dense grid-cols-2 gap-px overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--border)] sm:grid-cols-4">
            {capabilities.map((item) => <div key={item.title} className="group bg-[var(--surface)] p-4 backdrop-blur-xl transition duration-300 hover:bg-[var(--surface-raised)]"><item.icon className="size-5 text-[var(--accent)] transition-transform duration-300 group-hover:scale-110" weight="duotone" /><p className="mt-5 text-sm font-semibold text-[var(--text-strong)]">{item.title}</p></div>)}
          </div>

          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-[var(--text-muted)]" aria-label="Workspace coverage">
            {workspaceCoverage.map((item) => <span key={item} className="flex items-center gap-2"><CheckCircle className="size-4 text-[var(--success)]" weight="fill" />{item}</span>)}
          </div>
        </div>
      </section>

      <section className="relative flex items-center px-6 pb-14 sm:px-10 lg:px-14 lg:py-20">
        <div className="glass-edge w-full overflow-hidden rounded-lg bg-[color-mix(in_srgb,var(--surface-raised)_74%,transparent)] p-7 sm:p-9">
          <div className="flex items-center justify-between"><div className="flex size-11 items-center justify-center rounded-md bg-[var(--accent-soft)] text-[var(--accent)]"><LockKey className="size-5" weight="duotone" /></div><Fingerprint className="size-7 text-[var(--cyan)]" weight="duotone" /></div>
          <p className="mt-7 font-mono text-[11px] font-semibold text-[var(--accent)]">SECURE ORGANIZATIONAL ACCESS</p>
          <h2 className="mt-3 text-3xl font-semibold text-[var(--text-strong)]">Welcome</h2>
          <p className="mt-3 max-w-md text-sm leading-6 text-[var(--text-muted)]">Continue with your Microsoft 365 organizational account to load the connected tenant workspace.</p>

          <label className="mt-7 flex cursor-pointer items-start gap-3 rounded-md border border-[var(--border)] bg-[var(--surface-muted)]/70 p-4 transition hover:border-[var(--border-strong)]">
            <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} className="mt-0.5 size-4 shrink-0 accent-[var(--accent)]" />
            <span><span className="block text-sm font-medium text-[var(--text-strong)]">Remember this browser</span><span className="mt-1 block text-xs leading-5 text-[var(--text-muted)]">Reuse the existing Microsoft organizational session on this device.</span></span>
          </label>

          <button onClick={login} disabled={loading} className="group mt-4 flex h-12 w-full items-center justify-center gap-3 rounded-md bg-[var(--accent-strong)] px-4 text-sm font-semibold text-white shadow-sm transition duration-300 hover:bg-[var(--accent)] hover:shadow-[0_12px_30px_rgb(8_126_234_/_0.24)] disabled:cursor-wait disabled:opacity-60">
            <MicrosoftLogo /><span>{loading ? "Opening Microsoft..." : "Continue with Microsoft"}</span><ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" weight="bold" />
          </button>
          {message && <p role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50/80 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200">{message}</p>}

          <nav aria-label="Legal and support" className="mt-7 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-[var(--text-muted)]">
            <Link href="/privacy" className="transition hover:text-[var(--accent)]">Privacy</Link>
            <Link href="/terms" className="transition hover:text-[var(--accent)]">Terms</Link>
            <Link href="/support" className="transition hover:text-[var(--accent)]">Support</Link>
          </nav>
        </div>
      </section>
    </div>
  </main>;
}

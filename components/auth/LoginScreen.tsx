"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { Check, Laptop, LockKeyhole, Moon, SearchCheck, ShieldCheck, Sun, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { useTheme } from "@/components/theme/ThemeProvider";

function MicrosoftLogo() {
  return <span className="grid size-[18px] grid-cols-2 gap-0.5" aria-hidden="true"><span className="bg-[#f25022]" /><span className="bg-[#7fba00]" /><span className="bg-[#00a4ef]" /><span className="bg-[#ffb900]" /></span>;
}

const capabilities = [
  { title: "Assess posture", icon: SearchCheck },
  { title: "Reduce risk", icon: ShieldCheck },
  { title: "Manage devices", icon: Laptop },
  { title: "Strengthen identity", icon: Users },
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

  return <main className="content-enter relative min-h-screen overflow-hidden bg-[var(--app-bg)] text-[var(--text)]">
    <button onClick={toggleTheme} aria-label={`Use ${resolvedTheme === "dark" ? "light" : "dark"} theme`} className="absolute right-5 top-5 z-20 grid size-10 place-items-center rounded-md bg-[var(--surface)] text-slate-600 shadow-sm transition hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-300">
      {resolvedTheme === "dark" ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
    </button>

    <div className="mx-auto grid min-h-screen max-w-[1500px] lg:grid-cols-[minmax(0,1.25fr)_minmax(400px,0.75fr)]">
      <section className="flex min-h-[620px] flex-col justify-center px-6 py-20 sm:px-10 lg:px-16 xl:px-20">
        <div className="max-w-3xl">
          <div className="brand-float w-fit"><Logo size={160} /></div>
          <p className="mt-7 text-4xl font-semibold leading-none text-slate-950 dark:text-white sm:text-5xl">Cloptyx</p>
          <h1 className="mt-5 max-w-2xl text-xl font-medium leading-8 text-slate-700 dark:text-slate-200 sm:text-2xl">Microsoft 365 Security, Identity, Intune and Governance Workspace</h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-slate-600 dark:text-slate-400 sm:text-base">Gain complete visibility into your Microsoft 365 environment, assess security posture, manage devices, and simplify administration from a single unified workspace.</p>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {capabilities.map((item) => <div key={item.title} className="interactive-surface rounded-lg bg-[var(--surface)] p-4 shadow-sm"><item.icon className="size-5 text-blue-600 dark:text-blue-400" /><p className="mt-4 text-sm font-semibold text-slate-800 dark:text-slate-100">{item.title}</p></div>)}
          </div>

          <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-600 dark:text-slate-400" aria-label="Workspace coverage">
            {workspaceCoverage.map((item) => <span key={item} className="flex items-center gap-2"><Check className="size-4 text-emerald-600 dark:text-emerald-400" />{item}</span>)}
          </div>
        </div>
      </section>

      <section className="flex items-center px-6 pb-12 sm:px-10 lg:px-12 lg:py-16">
        <div className="surface-raised w-full border border-slate-200/80 p-7 dark:border-slate-700/70 sm:p-9">
          <div className="flex size-11 items-center justify-center rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300"><LockKeyhole className="size-5" /></div>
          <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-300">Secure organizational access</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-950 dark:text-white">Sign in to Cloptyx</h2>
          <p className="mt-3 max-w-md text-sm leading-6 text-slate-600 dark:text-slate-400">Sign in securely using your Microsoft 365 organizational account.</p>

          <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-md border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-blue-300 dark:border-slate-700 dark:bg-slate-800/50 dark:hover:border-blue-700">
            <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} className="mt-0.5 size-4 shrink-0 accent-blue-600" />
            <span><span className="block text-sm font-medium text-slate-800 dark:text-slate-100">Remember me on this device</span><span className="mt-1 block text-xs leading-5 text-slate-500 dark:text-slate-400">Allow Microsoft to reuse this browser&apos;s existing organizational session.</span></span>
          </label>

          <button onClick={login} disabled={loading} className="mt-4 flex h-12 w-full items-center justify-center gap-3 rounded-md bg-[#0f172a] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1e293b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 disabled:cursor-wait disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500">
            <MicrosoftLogo />{loading ? "Opening Microsoft..." : "Continue with Microsoft"}
          </button>
          {message && <p role="alert" className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/60 dark:text-red-200">{message}</p>}

          <nav aria-label="Legal and support" className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
            <Link href="/privacy" className="hover:text-blue-700 dark:hover:text-blue-300">Privacy</Link>
            <Link href="/terms" className="hover:text-blue-700 dark:hover:text-blue-300">Terms</Link>
            <Link href="/support" className="hover:text-blue-700 dark:hover:text-blue-300">Support</Link>
          </nav>
        </div>
      </section>
    </div>
  </main>;
}

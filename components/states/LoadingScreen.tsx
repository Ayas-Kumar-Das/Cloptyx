import { Logo } from "@/components/brand/Logo";

export function LoadingScreen({ fullScreen = false }: { fullScreen?: boolean }) {
  return <div className={`grid place-items-center bg-[var(--app-bg)] px-6 text-center ${fullScreen ? "min-h-screen" : "min-h-[calc(100dvh-72px)]"}`} role="status" aria-live="polite">
    <div className="loading-fade w-full max-w-sm">
      <div className="brand-float relative mx-auto grid size-24 place-items-center"><Logo size={76} /></div>
      <p className="mt-7 font-mono text-[10px] font-semibold text-[var(--accent)]">SECURE WORKSPACE</p>
      <h1 className="mt-2 text-xl font-semibold text-[var(--text-strong)]">Loading tenant data</h1>
      <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">Cloptyx is retrieving the latest authorized Microsoft 365 information.</p>
      <div className="mx-auto mt-6 flex w-28 gap-1" aria-hidden="true"><span className="h-1 flex-1 animate-pulse bg-[var(--accent)]" /><span className="h-1 flex-1 animate-pulse bg-[var(--cyan)] [animation-delay:140ms]" /><span className="h-1 flex-1 animate-pulse bg-[var(--violet)] [animation-delay:280ms]" /></div>
      <span className="sr-only">Loading</span>
    </div>
  </div>;
}

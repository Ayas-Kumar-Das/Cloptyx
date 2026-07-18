import { Logo } from "@/components/brand/Logo";

export function LoadingScreen({ fullScreen = false }: { fullScreen?: boolean }) {
  return <div className={`grid place-items-center bg-[var(--app-bg)] px-6 text-center ${fullScreen ? "min-h-screen" : "min-h-[calc(100dvh-72px)]"}`} role="status" aria-live="polite">
    <div className="loading-fade max-w-sm">
      <div className="relative mx-auto grid size-28 place-items-center"><span className="absolute inset-0 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600 dark:border-blue-950 dark:border-t-blue-400" aria-hidden="true" /><Logo size={76} /></div>
      <h1 className="mt-7 text-xl font-semibold text-slate-950 dark:text-white">Hold on...</h1>
      <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">Please wait while Cloptyx retrieves your latest information.</p>
      <span className="sr-only">Loading</span>
    </div>
  </div>;
}

import Loader from "@/components/kokonutui/loader";

export function LoadingScreen({ fullScreen = false }: { fullScreen?: boolean }) {
  return <div className={`grid place-items-center bg-[var(--app-bg)] px-6 text-center ${fullScreen ? "min-h-screen" : "min-h-[calc(100dvh-72px)]"}`} role="status" aria-live="polite">
    <Loader
      className="loading-fade cloptyx-loader"
      size="lg"
      title="Loading tenant data"
      subtitle="Retrieving the latest authorized Microsoft 365 information."
    />
  </div>;
}

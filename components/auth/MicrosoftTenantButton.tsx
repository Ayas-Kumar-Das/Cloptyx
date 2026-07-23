"use client";

function MicrosoftLogo() {
  return (
    <span className="grid size-[18px] grid-cols-2 gap-0.5" aria-hidden="true">
      <span className="bg-[#f25022]" />
      <span className="bg-[#7fba00]" />
      <span className="bg-[#00a4ef]" />
      <span className="bg-[#ffb900]" />
    </span>
  );
}

export function MicrosoftTenantButton({ loading, onClick }: { loading: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} disabled={loading} aria-busy={loading} className="auth-microsoft-button">
      <MicrosoftLogo />
      <span>{loading ? "Connecting..." : "Sign in with Microsoft"}</span>
    </button>
  );
}

import Image from "next/image";

function ShimmerBrandName() {
  return <p className="auth-brand-name">Cloptyx</p>;
}

export function AuthBrandPanel() {
  return (
    <section className="auth-brand-panel" aria-label="Cloptyx">
      <div className="auth-brand-lockup">
        <Image
          src="/cloptyx-logo.svg"
          alt="Cloptyx"
          width={1056}
          height={576}
          className="auth-brand-logo"
          priority
          unoptimized
        />
        <ShimmerBrandName />
        <h1 className="auth-tagline">
          <span>Manage Smarter.</span>
          <span>Secure Better.</span>
          <span>Grow Faster.</span>
        </h1>
      </div>
    </section>
  );
}

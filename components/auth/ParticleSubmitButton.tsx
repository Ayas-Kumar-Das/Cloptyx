"use client";

import { ArrowRight } from "@phosphor-icons/react/ssr";
import { useEffect, useState } from "react";

const particles = Array.from({ length: 8 }, (_, index) => index);

export function ParticleSubmitButton({ loading }: { loading: boolean }) {
  const [burst, setBurst] = useState(false);

  useEffect(() => {
    if (!burst) return;
    const timer = window.setTimeout(() => setBurst(false), 700);
    return () => window.clearTimeout(timer);
  }, [burst]);

  return (
    <button
      type="submit"
      disabled={loading}
      aria-busy={loading}
      onPointerDown={() => setBurst(true)}
      className={`auth-primary-button ${burst ? "is-bursting" : ""}`}
    >
      <span className="auth-particle-field" aria-hidden="true">
        {particles.map((particle) => <i key={particle} />)}
      </span>
      <span>{loading ? "Signing in..." : "Sign in"}</span>
      <ArrowRight className="size-4" weight="bold" />
    </button>
  );
}

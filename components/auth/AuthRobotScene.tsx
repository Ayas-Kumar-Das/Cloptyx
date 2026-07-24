"use client";

import { Component, type ReactNode, useEffect, useState } from "react";
import { SplineFallback } from "@/components/auth/SplineFallback";
import { SplineScene } from "@/components/ui/splite";
import { Spotlight } from "@/components/ui/spotlight";

const scene = "https://prod.spline.design/kZDDjO5HuC9GJUM2/scene.splinecode";

class RobotBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    // Authentication stays available when the decorative scene cannot load.
  }

  render() {
    return this.state.failed ? <SplineFallback /> : this.props.children;
  }
}

export function AuthRobotScene() {
  const [enabled, setEnabled] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 640px)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setEnabled(desktop.matches && !reducedMotion.matches);
    update();
    desktop.addEventListener("change", update);
    reducedMotion.addEventListener("change", update);
    return () => {
      desktop.removeEventListener("change", update);
      reducedMotion.removeEventListener("change", update);
    };
  }, []);

  return (
    <section className="auth-robot-panel" aria-label="Cloptyx digital assistant">
      <div className="auth-robot-context" aria-hidden="true">
        <span>Microsoft 365 intelligence</span>
        <strong>Secure decisions start with clear signals.</strong>
      </div>
      <Spotlight />
      <div className={`auth-robot-stage ${loaded ? "is-loaded" : ""}`}>
        {enabled ? (
          <RobotBoundary>
            <SplineScene
              scene={scene}
              className="auth-spline-canvas"
              fallback={<SplineFallback />}
              onLoad={() => setLoaded(true)}
            />
          </RobotBoundary>
        ) : (
          <div className="auth-robot-static" aria-hidden="true" />
        )}
      </div>
    </section>
  );
}

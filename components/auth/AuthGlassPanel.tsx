"use client";

import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useCallback, useEffect, useRef, type FormEvent } from "react";
import { AuthErrorState } from "@/components/auth/AuthErrorState";
import { CredentialsForm } from "@/components/auth/CredentialsForm";
import { MicrosoftTenantButton } from "@/components/auth/MicrosoftTenantButton";

type AuthGlassPanelProps = {
  email: string;
  password: string;
  rememberMe: boolean;
  showPassword: boolean;
  loadingMethod: "credentials" | "microsoft" | null;
  message: string;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onRememberMeChange: (value: boolean) => void;
  onTogglePassword: () => void;
  onCredentialsSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onMicrosoftClick: () => void;
};

export function AuthGlassPanel(props: AuthGlassPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const rotateXValue = useMotionValue(0);
  const rotateYValue = useMotionValue(0);
  const rotateX = useSpring(rotateXValue, { stiffness: 180, damping: 24, mass: 0.6 });
  const rotateY = useSpring(rotateYValue, { stiffness: 180, damping: 24, mass: 0.6 });

  const resetPointer = useCallback(() => {
    rotateXValue.set(0);
    rotateYValue.set(0);
    panelRef.current?.style.setProperty("--glass-x", "50%");
    panelRef.current?.style.setProperty("--glass-y", "18%");
  }, [rotateXValue, rotateYValue]);

  useEffect(() => {
    if (prefersReducedMotion) return;

    function trackPointer(event: globalThis.PointerEvent) {
      if (event.pointerType === "touch" || !panelRef.current) return;
      const bounds = panelRef.current.getBoundingClientRect();
      const inside = event.clientX >= bounds.left
        && event.clientX <= bounds.right
        && event.clientY >= bounds.top
        && event.clientY <= bounds.bottom;
      if (!inside) {
        resetPointer();
        return;
      }
      const x = (event.clientX - bounds.left) / bounds.width;
      const y = (event.clientY - bounds.top) / bounds.height;
      rotateXValue.set((0.5 - y) * 4);
      rotateYValue.set((x - 0.5) * 4);
      panelRef.current.style.setProperty("--glass-x", `${x * 100}%`);
      panelRef.current.style.setProperty("--glass-y", `${y * 100}%`);
    }

    window.addEventListener("pointermove", trackPointer, { passive: true });
    window.addEventListener("blur", resetPointer);
    return () => {
      window.removeEventListener("pointermove", trackPointer);
      window.removeEventListener("blur", resetPointer);
    };
  }, [prefersReducedMotion, resetPointer, rotateXValue, rotateYValue]);

  return (
    <section className="auth-panel-area" aria-label="Sign in">
      <motion.div
        ref={panelRef}
        className="auth-glass-panel"
        onPointerLeave={resetPointer}
        onPointerCancel={resetPointer}
        onHoverEnd={resetPointer}
        style={{
          rotateX: prefersReducedMotion ? 0 : rotateX,
          rotateY: prefersReducedMotion ? 0 : rotateY,
          transformPerspective: 1200,
        }}
      >
        <header>
          <h2>Welcome!</h2>
          <p>Sign in to your Cloptyx workspace.</p>
        </header>
        <CredentialsForm
          email={props.email}
          password={props.password}
          rememberMe={props.rememberMe}
          showPassword={props.showPassword}
          loading={props.loadingMethod === "credentials"}
          onEmailChange={props.onEmailChange}
          onPasswordChange={props.onPasswordChange}
          onRememberMeChange={props.onRememberMeChange}
          onTogglePassword={props.onTogglePassword}
          onSubmit={props.onCredentialsSubmit}
        />
        <div className="auth-divider"><span>or</span></div>
        <MicrosoftTenantButton
          loading={props.loadingMethod === "microsoft"}
          onClick={props.onMicrosoftClick}
        />
        <AuthErrorState message={props.message} />
        <p className="auth-invitation-note">Accounts are created by invitation only.</p>
      </motion.div>
    </section>
  );
}

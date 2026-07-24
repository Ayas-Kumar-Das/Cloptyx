"use client";

import Image from "next/image";
import type { FormEvent } from "react";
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
  return (
    <section className="auth-panel-area" aria-label="Sign in">
      <div className="auth-glass-panel">
        <Image
          src="/cloptyx-logo.svg"
          alt="Cloptyx"
          width={1056}
          height={576}
          className="auth-panel-logo"
          priority
          unoptimized
        />
        <header className="auth-panel-brand">
          <h1>Cloptyx</h1>
          <p>Sign in to your workspace</p>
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
        <p className="auth-panel-tagline">Manage Smarter. Secure Better. Grow Faster.</p>
      </div>
    </section>
  );
}

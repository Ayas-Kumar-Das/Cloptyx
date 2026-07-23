"use client";

import Link from "next/link";
import { Eye, EyeSlash } from "@phosphor-icons/react/ssr";
import type { FormEvent } from "react";
import { ParticleSubmitButton } from "@/components/auth/ParticleSubmitButton";

type CredentialsFormProps = {
  email: string;
  password: string;
  rememberMe: boolean;
  showPassword: boolean;
  loading: boolean;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onRememberMeChange: (value: boolean) => void;
  onTogglePassword: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export function CredentialsForm(props: CredentialsFormProps) {
  return (
    <form onSubmit={props.onSubmit} className="auth-form">
      <label className="auth-field">
        <span>Email</span>
        <input
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          required
          value={props.email}
          onChange={(event) => props.onEmailChange(event.target.value)}
        />
      </label>
      <label className="auth-field">
        <span>Password</span>
        <span className="auth-password-control">
          <input
            type={props.showPassword ? "text" : "password"}
            name="password"
            autoComplete="current-password"
            required
            value={props.password}
            onChange={(event) => props.onPasswordChange(event.target.value)}
          />
          <button
            type="button"
            onClick={props.onTogglePassword}
            aria-label={props.showPassword ? "Hide password" : "Show password"}
          >
            {props.showPassword ? <EyeSlash /> : <Eye />}
          </button>
        </span>
      </label>
      <div className="auth-form-options">
        <label>
          <input
            type="checkbox"
            checked={props.rememberMe}
            onChange={(event) => props.onRememberMeChange(event.target.checked)}
          />
          <span>Remember me</span>
        </label>
        <Link href="/forgot-password">Forgot password?</Link>
      </div>
      <ParticleSubmitButton loading={props.loading} />
    </form>
  );
}

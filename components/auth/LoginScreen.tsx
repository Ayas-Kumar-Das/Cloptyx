"use client";

import { signIn } from "next-auth/react";
import { type FormEvent, useEffect, useState } from "react";
import { AuthBackgroundVideo } from "@/components/auth/AuthBackgroundVideo";
import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { AuthGlassPanel } from "@/components/auth/AuthGlassPanel";

type LoadingMethod = "credentials" | "microsoft" | null;

export function LoginScreen() {
  const [loadingMethod, setLoadingMethod] = useState<LoadingMethod>(null);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  useEffect(() => {
    setRememberMe(localStorage.getItem("cloptyx-remember-me") === "true");
    const error = new URLSearchParams(window.location.search).get("error");
    if (error) {
      const errors: Record<string, string> = {
        CredentialsSignin: "Email or password is incorrect.",
        InvitationRequired: "This tenant is already connected. Ask its Cloptyx administrator to invite your account.",
        AccountInactive: "This Cloptyx account is not active. Contact your administrator.",
        MicrosoftProfileUnavailable: "Microsoft did not return a usable work account profile.",
        MicrosoftEmailUnavailable: "Your Microsoft work account does not expose an email address or user principal name.",
        MicrosoftTokenUnavailable: "Microsoft did not issue a sign-in token. Please try again.",
        TenantProfileUnavailable: "Cloptyx could not read this Microsoft 365 organization.",
        TenantTokenUnavailable: "Microsoft did not issue tenant access. Try again and accept the requested access.",
        OAuthCallback: "Microsoft could not complete the sign-in callback. Check the configured redirect URL and secret.",
        OAuthSignin: "Cloptyx could not start Microsoft sign-in. Check the Entra application configuration.",
        AccessDenied: "Microsoft sign-in was denied or the account is not authorized.",
      };
      setMessage(errors[error] ?? "Sign-in failed. Please try again.");
    }
  }, []);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loadingMethod) return;
    setLoadingMethod("credentials");
    setMessage("");
    localStorage.setItem("cloptyx-remember-me", String(rememberMe));
    try {
      const result = await signIn("credentials", {
        email,
        password,
        rememberMe: String(rememberMe),
        redirect: false,
        callbackUrl: "/dashboard/overview",
      });
      if (result?.ok) {
        window.location.assign(result.url ?? "/dashboard/overview");
        return;
      }
      setMessage(result?.error === "TooManyAttempts" ? "Too many attempts. Try again in 15 minutes." : "Email or password is incorrect.");
    } catch {
      setMessage("Cloptyx could not reach the sign-in service. Please try again.");
    }
    setLoadingMethod(null);
  }

  async function microsoftLogin() {
    if (loadingMethod) return;
    setLoadingMethod("microsoft");
    setMessage("");
    try {
      const response = await fetch("/api/auth/microsoft-status", { cache: "no-store" });
      const status = await response.json() as { configured?: boolean };
      if (!status.configured) {
        setMessage("Microsoft sign-in is not configured.");
        setLoadingMethod(null);
        return;
      }
      await signIn("azure-ad", { callbackUrl: "/dashboard/overview" }, { prompt: "login" });
    } catch {
      setMessage("Cloptyx could not start Microsoft sign-in. Please try again.");
      setLoadingMethod(null);
    }
  }

  return (
    <main className="auth-scene">
      <AuthBackgroundVideo />
      <div className="auth-layout">
        <AuthBrandPanel />
        <AuthGlassPanel
          email={email}
          password={password}
          rememberMe={rememberMe}
          showPassword={showPassword}
          loadingMethod={loadingMethod}
          message={message}
          onEmailChange={setEmail}
          onPasswordChange={setPassword}
          onRememberMeChange={setRememberMe}
          onTogglePassword={() => setShowPassword((value) => !value)}
          onCredentialsSubmit={login}
          onMicrosoftClick={microsoftLogin}
        />
      </div>
    </main>
  );
}

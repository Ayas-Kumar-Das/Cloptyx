"use client";

import { signIn } from "next-auth/react";
import { type FormEvent, useEffect, useState } from "react";
import { AuthBackgroundVideo } from "@/components/auth/AuthBackgroundVideo";
import { AuthGlassPanel } from "@/components/auth/AuthGlassPanel";
import { AuthRobotScene } from "@/components/auth/AuthRobotScene";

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
      setMessage(error === "CredentialsSignin" ? "Email or password is incorrect." : "Sign-in failed. Please try again.");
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
        <AuthRobotScene />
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

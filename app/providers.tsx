"use client";

import { SessionProvider } from "next-auth/react";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { CookieConsentProvider } from "@/components/privacy/CookieConsentProvider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <CookieConsentProvider>
        <ThemeProvider>{children}</ThemeProvider>
      </CookieConsentProvider>
    </SessionProvider>
  );
}

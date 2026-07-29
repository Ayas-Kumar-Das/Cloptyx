"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { CookieService } from "@/lib/privacy/cookie-service";
import { CONSENT_VERSION, defaultConsentPreferences, type ConsentPreferences } from "@/lib/privacy/catalog";

type ConsentContextValue = {
  preferences: ConsentPreferences;
  ready: boolean;
  acceptAll: () => Promise<void>;
  acceptEssential: () => Promise<void>;
  savePreferences: (preferences: ConsentPreferences) => Promise<void>;
  resetPreferences: () => Promise<void>;
  getPreferences: () => ConsentPreferences;
};

const ConsentContext = createContext<ConsentContextValue | null>(null);

export function CookieConsentProvider({ children }: { children: React.ReactNode }) {
  const { status } = useSession();
  const [preferences, setPreferences] = useState(defaultConsentPreferences);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setPreferences(CookieService.getPreferences());
    setReady(true);
  }, []);

  const sync = useCallback(async (next: ConsentPreferences, source: string) => {
    const normalized: ConsentPreferences = { ...next, essential: true, analytics: false, marketing: false };
    CookieService.updatePreferences(normalized);
    setPreferences(normalized);
    if (status === "authenticated") {
      await fetch("/api/privacy/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...normalized, source, version: CONSENT_VERSION }),
      });
    }
  }, [status]);

  const value = useMemo<ConsentContextValue>(() => ({
    preferences,
    ready,
    acceptAll: () => sync({ essential: true, functional: true, analytics: false, marketing: false }, "accept-all"),
    acceptEssential: () => sync(defaultConsentPreferences, "essential-only"),
    savePreferences: (next) => sync(next, "settings"),
    resetPreferences: async () => {
      CookieService.clearPreferences();
      await sync(defaultConsentPreferences, "reset");
    },
    getPreferences: () => CookieService.getPreferences(),
  }), [preferences, ready, sync]);

  return <ConsentContext.Provider value={value}>{children}</ConsentContext.Provider>;
}

export function useCookieConsent() {
  const context = useContext(ConsentContext);
  if (!context) throw new Error("useCookieConsent must be used inside CookieConsentProvider");
  return context;
}

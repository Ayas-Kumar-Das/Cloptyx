import type { ConsentPreferences } from "./catalog";
import { CONSENT_STORAGE_KEY, CONSENT_VERSION, defaultConsentPreferences } from "./catalog";

type SecureCookieOptions = {
  maxAge?: number;
  sameSite?: "Lax" | "Strict";
  path?: string;
};

export const CookieService = {
  readCookie(header: string | null, name: string) {
    if (!header) return null;
    const match = header.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${name}=`));
    return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
  },
  writeCookie(name: string, value: string, options: SecureCookieOptions = {}) {
    const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
    const maxAge = options.maxAge === undefined ? "" : `; Max-Age=${Math.max(0, options.maxAge)}`;
    return `${name}=${encodeURIComponent(value)}; Path=${options.path ?? "/"}; HttpOnly; SameSite=${options.sameSite ?? "Lax"}${maxAge}${secure}`;
  },
  deleteCookie(name: string, path = "/") {
    return this.writeCookie(name, "", { path, maxAge: 0, sameSite: "Strict" });
  },
  getPreferences(): ConsentPreferences {
    if (typeof window === "undefined") return defaultConsentPreferences;
    try {
      const stored = JSON.parse(localStorage.getItem(CONSENT_STORAGE_KEY) ?? "{}") as Partial<ConsentPreferences> & { version?: string };
      if (stored.version !== CONSENT_VERSION) return defaultConsentPreferences;
      return {
        essential: true,
        functional: Boolean(stored.functional),
        analytics: false,
        marketing: false,
      };
    } catch {
      return defaultConsentPreferences;
    }
  },
  updatePreferences(preferences: ConsentPreferences) {
    if (typeof window === "undefined") return;
    localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify({ ...preferences, essential: true, analytics: false, marketing: false, version: CONSENT_VERSION, updatedAt: new Date().toISOString() }));
  },
  clearPreferences() {
    if (typeof window !== "undefined") localStorage.removeItem(CONSENT_STORAGE_KEY);
  },
};

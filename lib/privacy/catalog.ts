export const CONSENT_VERSION = "2026.07";
export const CONSENT_STORAGE_KEY = "cloptyx-privacy-preferences-v1";

export type ConsentPreferences = {
  essential: true;
  functional: boolean;
  analytics: boolean;
  marketing: false;
};

export const defaultConsentPreferences: ConsentPreferences = {
  essential: true,
  functional: false,
  analytics: false,
  marketing: false,
};

export const cookieCategories = [
  {
    id: "essential",
    title: "Essential",
    description: "Required for authentication, request integrity, tenant selection, and secure session continuity.",
    enabled: true,
    configurable: false,
  },
  {
    id: "functional",
    title: "Functional",
    description: "Allows Cloptyx to remember interface preferences stored locally in this browser.",
    enabled: true,
    configurable: true,
  },
  {
    id: "analytics",
    title: "Analytics",
    description: "Reserved for privacy-respecting product analytics. No analytics provider is currently configured.",
    enabled: false,
    configurable: true,
  },
  {
    id: "marketing",
    title: "Marketing",
    description: "Cloptyx does not use advertising cookies, tracking pixels, or cross-site marketing technologies.",
    enabled: false,
    configurable: false,
  },
] as const;

export const cookieInventory = [
  { name: "__Secure-next-auth.session-token", category: "Essential", purpose: "Encrypted authenticated session", provider: "Cloptyx", retention: "Up to 30 days with Remember Me; otherwise an 8-hour platform session", party: "First-party" },
  { name: "__Host-next-auth.csrf-token", category: "Essential", purpose: "Cross-site request forgery protection", provider: "Cloptyx / NextAuth", retention: "Session", party: "First-party" },
  { name: "__Secure-next-auth.callback-url", category: "Essential", purpose: "Returns the user to the requested Cloptyx page after authentication", provider: "Cloptyx / NextAuth", retention: "Session", party: "First-party" },
  { name: "cloptyx-oauth-state", category: "Essential", purpose: "Validates Microsoft OAuth state during tenant connection", provider: "Cloptyx", retention: "10 minutes", party: "First-party" },
  { name: "cloptyx-tenant", category: "Essential", purpose: "Selects the authorized Microsoft 365 tenant on the server", provider: "Cloptyx", retention: "30 days", party: "First-party" },
] as const;

export const localPreferenceInventory = [
  { name: "Theme preference", key: "cloptyx-theme-preference-v2" },
  { name: "Open navigation group", key: "cloptyx-navigation-groups" },
  { name: "Privacy preferences", key: CONSENT_STORAGE_KEY },
] as const;

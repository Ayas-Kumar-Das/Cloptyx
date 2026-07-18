export const productionUrl = "https://cloptyx.vercel.app";

export function configureProductionAuthUrl() {
  if (process.env.VERCEL_ENV !== "production") return;
  const configuredUrl = process.env.NEXTAUTH_URL?.trim();
  if (!configuredUrl || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/i.test(configuredUrl)) {
    process.env.NEXTAUTH_URL = productionUrl;
  }
}

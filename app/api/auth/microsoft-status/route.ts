import { configureProductionAuthUrl, productionUrl } from "@/lib/deployment";

export function GET() {
  configureProductionAuthUrl();
  const hasRealValue = (value: string | undefined) =>
    Boolean(value && !value.startsWith("PASTE_"));

  const validAuthUrl = process.env.VERCEL_ENV !== "production" || process.env.NEXTAUTH_URL === productionUrl;

  const configured =
    hasRealValue(process.env.MICROSOFT_CLIENT_ID) &&
    hasRealValue(process.env.MICROSOFT_CLIENT_SECRET) &&
    Boolean(process.env.NEXTAUTH_SECRET) &&
    Boolean(process.env.NEXTAUTH_URL) &&
    validAuthUrl;

  return Response.json({
    configured,
    providerId: "azure-ad",
    missing: {
      MICROSOFT_CLIENT_ID: !hasRealValue(process.env.MICROSOFT_CLIENT_ID),
      MICROSOFT_CLIENT_SECRET: !hasRealValue(process.env.MICROSOFT_CLIENT_SECRET),
      NEXTAUTH_SECRET: !process.env.NEXTAUTH_SECRET,
      NEXTAUTH_URL: !process.env.NEXTAUTH_URL,
    },
    authUrlValid: validAuthUrl,
  });
}

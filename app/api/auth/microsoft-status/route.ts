export function GET() {
  const hasRealValue = (value: string | undefined) =>
    Boolean(value && !value.startsWith("PASTE_"));

  const configured =
    hasRealValue(process.env.MICROSOFT_CLIENT_ID) &&
    hasRealValue(process.env.MICROSOFT_CLIENT_SECRET) &&
    Boolean(process.env.NEXTAUTH_SECRET) &&
    Boolean(process.env.NEXTAUTH_URL);

  return Response.json({
    configured,
    providerId: "azure-ad",
    missing: {
      MICROSOFT_CLIENT_ID: !hasRealValue(process.env.MICROSOFT_CLIENT_ID),
      MICROSOFT_CLIENT_SECRET: !hasRealValue(process.env.MICROSOFT_CLIENT_SECRET),
      NEXTAUTH_SECRET: !process.env.NEXTAUTH_SECRET,
      NEXTAUTH_URL: !process.env.NEXTAUTH_URL,
    },
  });
}

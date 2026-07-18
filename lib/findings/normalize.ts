import type { SecureScoreControl } from "@/lib/graph/services/security";
import type { Finding } from "@/types/findings";

function plainText(value?: string) {
  return (value ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function effort(value?: string): Finding["effort"] {
  const normalized = value?.toLowerCase();
  if (normalized === "low" || normalized === "medium" || normalized === "high") return normalized;
  return undefined;
}

export function normalizeSecureScoreFinding(profile: SecureScoreControl): Finding {
  return {
    id: profile.id,
    title: plainText(profile.title) || profile.id,
    description: plainText(profile.remediation) || "Microsoft did not provide a concise remediation summary.",
    category: profile.category ?? "Uncategorized",
    severity: "informational",
    severitySource: "Unavailable",
    source: "Microsoft Secure Score",
    status: "open",
    scoreImpact: profile.maxScore,
    effort: effort(profile.implementationCost),
    businessImpact: profile.threats?.length ? `Related threat areas: ${profile.threats.join(", ")}.` : undefined,
    recommendation: plainText(profile.remediation) || undefined,
  };
}

export type StatusTone = "positive" | "negative" | "warning" | "info" | "neutral";

const toneByStatus = new Map<string, StatusTone>([
  ["active", "positive"], ["available", "positive"], ["compliant", "positive"],
  ["connected", "positive"], ["current", "positive"], ["enabled", "positive"],
  ["granted", "positive"], ["healthy", "positive"], ["implemented", "positive"],
  ["live", "positive"], ["passed", "positive"], ["success", "positive"],
  ["succeeded", "positive"], ["verified", "positive"],
  ["blocked", "negative"], ["disabled", "negative"], ["expired", "negative"],
  ["failed", "negative"], ["inactive", "negative"], ["non compliant", "negative"],
  ["noncompliant", "negative"], ["suspended", "negative"], ["unavailable", "negative"],
  ["unverified", "negative"],
  ["in progress", "warning"], ["other", "warning"], ["partial", "warning"],
  ["pending", "warning"], ["review", "warning"], ["soon", "warning"],
  ["unknown", "warning"], ["warning", "warning"],
  ["current collection", "info"], ["current collection process", "info"],
  ["draft", "info"], ["not applicable", "info"], ["tenant identified", "info"],
]);

function normalizeStatus(value: string) {
  return value.trim().replaceAll("_", " ").replaceAll("-", " ").replace(/\s+/g, " ").toLowerCase();
}

export function getStatusTone(value: string): StatusTone {
  const normalized = normalizeStatus(value);
  const exact = toneByStatus.get(normalized);
  if (exact) return exact;
  if (/^(current collection|tenant identified)\b/.test(normalized)) return "info";
  if (/^(pending|in progress|review|expiring)\b/.test(normalized)) return "warning";
  if (/^(failed|expired|unavailable|non compliant|inactive|disabled|blocked)\b/.test(normalized)) return "negative";
  if (/^(success|active|available|enabled|compliant|connected|healthy|verified|granted)\b/.test(normalized)) return "positive";
  return "neutral";
}

export function formatStatusLabel(value: string) {
  const normalized = value.trim().replaceAll("_", " ").replace(/\s+/g, " ");
  if (!normalized) return "Unknown";
  return normalized.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

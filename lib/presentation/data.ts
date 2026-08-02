const GUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const HEX_IDENTIFIER_PATTERN = /^[0-9a-f]{24,}$/i;

export function reportNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string" || !value.trim()) return null;
  const parsed = Number(value.replaceAll(",", ""));
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatNumber(value: unknown): string {
  const parsed = reportNumber(value);
  return parsed === null ? "Not reported" : new Intl.NumberFormat("en-US").format(parsed);
}

export function formatStorage(value: unknown): string {
  const bytes = reportNumber(value);
  if (bytes === null) return "Not reported";
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB", "PB"];
  const unit = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const amount = bytes / 1024 ** unit;
  return `${amount.toLocaleString("en-US", { maximumFractionDigits: amount >= 100 ? 0 : amount >= 10 ? 1 : 2 })} ${units[unit]}`;
}

export function storageSummary(usedValue: unknown, maximumValue: unknown) {
  const used = reportNumber(usedValue);
  const maximum = reportNumber(maximumValue);
  const remaining = used !== null && maximum !== null ? Math.max(0, maximum - used) : null;
  const percentage = used !== null && maximum && maximum > 0 ? Math.round((used / maximum) * 1000) / 10 : null;
  return { "Storage used": formatStorage(used), "Storage maximum": maximum === null ? "Not reported by Microsoft Graph" : formatStorage(maximum), "Storage remaining": remaining === null ? "Not reported by Microsoft Graph" : formatStorage(remaining), "Storage used percentage": percentage === null ? "Not reported by Microsoft Graph" : `${percentage}%` };
}

export function isOpaqueIdentifier(value: unknown): boolean {
  if (typeof value !== "string") return false;
  return GUID_PATTERN.test(value.trim()) || HEX_IDENTIFIER_PATTERN.test(value.trim().replaceAll("-", ""));
}

export function reportIdentity(value: unknown, fallback: string): string {
  if (typeof value !== "string" || !value.trim() || isOpaqueIdentifier(value)) return fallback;
  return value.trim();
}

export function reportActivityStatus(row: Record<string, string>): string {
  if (row["Is Deleted"]?.toLowerCase() === "true") return "Deleted";
  return row["Last Activity Date"] ? "Active" : "No Recent Activity";
}

export function titleCaseStatus(value: string): string {
  const normalized = value.trim().replaceAll("_", " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  const points = normalized.match(/^(\d+(?:\.\d+)?)(?:\s*\/\s*(\d+(?:\.\d+)?|\?))?\s*pts?$/);
  if (points) return points[2] ? `${points[1]} / ${points[2]} pts` : `${points[1]} pts`;
  const compact = normalized.replaceAll(" ", "");
  const aliases: Record<string, string> = {
    "n/a": "N/A",
    success: "Successful",
    partiallyimplemented: "Partially Implemented",
    notimplemented: "Not Implemented",
    notapplicable: "Not Applicable",
    unknown: "Unknown",
  };
  return aliases[compact] ?? normalized.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export type StatusTone = "success" | "danger" | "warning" | "info" | "neutral" | "special";

const STATUS_GROUPS: Record<Exclude<StatusTone, "neutral">, Set<string>> = {
  danger: new Set([
    "blocked", "critical", "deleted", "disconnected", "error", "expired", "failed", "failure",
    "assessment error", "evidence unavailable", "high risk", "non-compliant", "noncompliant", "not implemented",
    "unavailable", "unhealthy", "unverified",
  ]),
  warning: new Set([
    "additional permission required", "attention required", "degraded", "expiring soon", "medium risk",
    "license required", "manual verification required", "needs review", "partial", "partially assessable",
    "partially implemented", "pending", "pending review", "permission required", "warning",
  ]),
  info: new Set([
    "assigned", "connected tenant", "current collection", "in progress", "informational", "live", "managed",
    "processing", "running", "tenant identity",
  ]),
  special: new Set(["exception", "exempted", "risk accepted", "third-party managed"]),
  success: new Set([
    "active", "available", "completed", "compliant", "connected", "current", "enabled", "healthy", "implemented",
    "passed", "protected", "success", "successful", "synced", "verified",
  ]),
};

const NEUTRAL_STATUSES = new Set([
  "cached", "disabled", "historical", "inactive", "n/a", "no data", "no data returned", "no recent activity",
  "not applicable", "not configured", "not licensed", "not reported", "not set", "unassigned", "unlicensed", "unknown", "unsupported",
]);

export function statusTone(value: string): StatusTone {
  const key = titleCaseStatus(value || "Unknown").toLowerCase();
  if (/^\d+(?:\.\d+)?(?:\s*\/\s*(?:\d+(?:\.\d+)?|\?))?\s*pts?$/.test(key) || NEUTRAL_STATUSES.has(key)) return "neutral";
  if (STATUS_GROUPS.danger.has(key)) return "danger";
  if (STATUS_GROUPS.warning.has(key)) return "warning";
  if (STATUS_GROUPS.info.has(key)) return "info";
  if (STATUS_GROUPS.special.has(key)) return "special";
  if (STATUS_GROUPS.success.has(key)) return "success";
  return "neutral";
}

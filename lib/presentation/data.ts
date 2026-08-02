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
  const compact = normalized.replaceAll(" ", "");
  const aliases: Record<string, string> = { success: "Successful", partiallyimplemented: "Partially Implemented", notimplemented: "Not Implemented", unknown: "Unknown" };
  return aliases[compact] ?? normalized.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

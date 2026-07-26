import { formatStatusLabel, getStatusTone } from "@/lib/presentation/status";

export function StatusBadge({ value, className = "" }: { value: string; className?: string }) {
  const label = formatStatusLabel(value);
  return <span className={`status-badge status-badge-${getStatusTone(value)} ${className}`} title={label}>{label}</span>;
}

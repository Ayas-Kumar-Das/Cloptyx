import type { ComplianceControl, ComplianceControlStatus } from "@/lib/graph/types";

export type AssessmentStatus = ComplianceControlStatus;

export function calculateFrameworkReadiness(statuses: AssessmentStatus[]) {
  const assessed = statuses.filter((status) => status === "passed" || status === "partial" || status === "open");
  const weighted = assessed.reduce((sum, status) => sum + (status === "passed" ? 1 : status === "partial" ? 0.5 : 0), 0);
  return {
    technicalReadiness: assessed.length ? Math.round((weighted / assessed.length) * 100) : null,
    assessmentCoverage: statuses.length ? Math.round((assessed.length / statuses.length) * 100) : null,
    assessed: assessed.length,
    manual: statuses.filter((status) => status === "manual").length,
    unavailable: statuses.filter((status) => ["evidenceUnavailable", "permissionRequired", "licenseRequired", "error"].includes(status)).length,
  };
}

export function calculateEvidenceCompleteness(controls: ComplianceControl[]) {
  const requiringEvidence = controls.filter((control) => control.status !== "notApplicable");
  const evidenced = requiringEvidence.filter((control) => control.status !== "evidenceUnavailable" && control.evidence.trim().length > 0);
  return requiringEvidence.length ? Math.round((evidenced.length / requiringEvidence.length) * 100) : null;
}

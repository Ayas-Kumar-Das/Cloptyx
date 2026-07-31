import type { ComplianceControl, ComplianceFramework } from "@/lib/graph/types";
import type { FrameworkDefinition, FrameworkDomain } from "@/lib/frameworks/catalog";
import { calculateEvidenceCompleteness, calculateFrameworkReadiness } from "@/lib/view-models/frameworks";

function searchable(control: ComplianceControl) {
  return [control.id, control.title, control.category, control.service, control.recommendation, control.objective, control.technicalImpact, ...control.threats]
    .filter(Boolean)
    .join(" ");
}

export function isMicrosoft365Control(control: Pick<ComplianceControl, "id" | "title" | "service">) {
  const value = `${control.id} ${control.title} ${control.service}`;
  return !/(?:^|[_\s-])(okta|atlassian|citrix(?:sf)?|salesforce|google|dropbox|box|slack|zoom|aws|gcp)(?:$|[_\s-])/i.test(value);
}

export function assessFramework(definition: FrameworkDefinition, evidence: ComplianceControl[]): ComplianceFramework {
  const matchedDomains = definition.domains.map((domain) => {
    const requirements = domain.evidence.map((pattern) => ({
      pattern,
      controls: evidence.filter((control) => pattern.test(searchable(control))),
    }));
    const controls = [...new Map(requirements.flatMap((requirement) => requirement.controls).map((control) => [control.id, control])).values()];
    return { domain, requirements, controls };
  });
  const controlsById = new Map<string, { control: ComplianceControl; domains: FrameworkDomain[] }>();
  matchedDomains.forEach(({ domain, controls }) => controls.forEach((control) => {
    const current = controlsById.get(control.id) ?? { control, domains: [] };
    current.domains.push(domain);
    controlsById.set(control.id, current);
  }));

  const controls = [...controlsById.values()].map(({ control, domains }) => ({
    ...control,
    id: `${definition.id}-${control.id}`,
    references: [{ name: `${definition.reference}: ${domains.map((item) => item.name).join(", ")}`, url: definition.sourceUrl }],
    frameworks: [definition.name],
    objective: `Supports ${domains.map((item) => item.name).join(", ")} within ${definition.name}.`,
    confidence: "Medium" as const,
  }));

  const readiness = calculateFrameworkReadiness(controls.map((control) => control.status));
  const coveredWeight = matchedDomains.reduce((sum, item) => {
    const requirementWeight = item.domain.weight / item.requirements.length;
    return sum + item.requirements.filter((requirement) => requirement.controls.length > 0).length * requirementWeight;
  }, 0);
  const totalWeight = definition.domains.reduce((sum, item) => sum + item.weight, 0);
  const domainReadiness = matchedDomains.flatMap(({ domain, requirements }) => requirements.flatMap((requirement) => {
    const result = calculateFrameworkReadiness(requirement.controls.map((control) => control.status));
    return result.technicalReadiness === null ? [] : [{ score: result.technicalReadiness, weight: domain.weight / requirements.length }];
  }));
  const assessedWeight = domainReadiness.reduce((sum, item) => sum + item.weight, 0);
  const technicalReadiness = assessedWeight
    ? Math.round(domainReadiness.reduce((sum, item) => sum + item.score * item.weight, 0) / assessedWeight)
    : readiness.technicalReadiness;
  const evidencedWeight = matchedDomains.reduce((sum, item) => {
    const requirementWeight = item.domain.weight / item.requirements.length;
    const evidenced = item.requirements.filter((requirement) => requirement.controls.some((control) => control.evidence.trim().length > 0 && !["evidenceUnavailable", "permissionRequired", "licenseRequired", "error"].includes(control.status)));
    return sum + evidenced.length * requirementWeight;
  }, 0);
  const passed = controls.filter((control) => control.status === "passed").length;
  const partial = controls.filter((control) => control.status === "partial").length;
  const open = controls.filter((control) => control.status === "open").length;

  return {
    id: definition.id,
    name: definition.name,
    version: definition.version,
    description: `Independent technical assessment across ${definition.domains.length} ${definition.publisher} control domains. This is not a certification or legal determination.`,
    source: `Cloptyx control mapping based on ${definition.publisher} reference ${definition.reference}`,
    availability: controls.length ? "partial" : "manual",
    score: technicalReadiness,
    assessmentCoverage: totalWeight ? Math.round((coveredWeight / totalWeight) * 100) : null,
    evidenceCompleteness: totalWeight ? Math.round((evidencedWeight / totalWeight) * 100) : calculateEvidenceCompleteness(controls),
    controls,
    passed,
    partial,
    open,
    availablePoints: controls.reduce((sum, control) => sum + control.maxScore, 0),
    achievedPoints: controls.reduce((sum, control) => sum + control.score, 0),
  };
}

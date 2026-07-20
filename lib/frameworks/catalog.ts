import type { ComplianceControl, ComplianceFramework } from "@/lib/graph/types";
import { calculateEvidenceCompleteness } from "@/lib/view-models/frameworks";

type CatalogEntry = { id: string; name: string; version: string; publisher: string; reference: string; sourceUrl: string; domain: string };

export const frameworkCatalog: CatalogEntry[] = [
  { id: "nist-csf-2", name: "NIST Cybersecurity Framework", version: "2.0", publisher: "NIST", reference: "PR.AA", sourceUrl: "https://www.nist.gov/cyberframework", domain: "Protect" },
  { id: "nist-800-53-r5", name: "NIST SP 800-53", version: "Revision 5", publisher: "NIST", reference: "IA-2", sourceUrl: "https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final", domain: "Identification and Authentication" },
  { id: "cis-m365", name: "CIS Microsoft 365 Foundations Benchmark", version: "Version managed by CIS", publisher: "Center for Internet Security", reference: "Identity and access recommendations", sourceUrl: "https://www.cisecurity.org/benchmark/microsoft_365", domain: "Identity" },
  { id: "cis-controls-8", name: "CIS Controls", version: "8.1", publisher: "Center for Internet Security", reference: "Control 6", sourceUrl: "https://www.cisecurity.org/controls/access-control-management", domain: "Access Control Management" },
  { id: "hipaa-security", name: "HIPAA Security Rule", version: "45 CFR Part 164", publisher: "US Department of Health and Human Services", reference: "164.312(d)", sourceUrl: "https://www.hhs.gov/hipaa/for-professionals/security/laws-regulations/index.html", domain: "Person or Entity Authentication" },
  { id: "iso-27001", name: "ISO 27001", version: "2022", publisher: "ISO", reference: "Annex A identity and authentication controls", sourceUrl: "https://www.iso.org/standard/27001", domain: "Access Control" },
  { id: "soc-2", name: "SOC 2", version: "Trust Services Criteria", publisher: "AICPA", reference: "CC6 logical access", sourceUrl: "https://www.aicpa-cima.com/topic/audit-assurance/audit-and-assurance-greater-than-soc-2", domain: "Logical Access" },
  { id: "pci-dss", name: "PCI DSS", version: "4.0.1", publisher: "PCI Security Standards Council", reference: "Requirement 8", sourceUrl: "https://www.pcisecuritystandards.org/document_library/", domain: "Identity and Access" },
  { id: "gdpr", name: "GDPR", version: "Regulation (EU) 2016/679", publisher: "European Union", reference: "Article 32", sourceUrl: "https://eur-lex.europa.eu/eli/reg/2016/679/oj", domain: "Security of Processing" },
  { id: "cmmc", name: "CMMC", version: "2.0", publisher: "US Department of Defense", reference: "Identification and Authentication", sourceUrl: "https://dodcio.defense.gov/CMMC/", domain: "Identification and Authentication" },
  { id: "mcsb", name: "Microsoft Cloud Security Benchmark", version: "2 preview", publisher: "Microsoft", reference: "Identity Management", sourceUrl: "https://learn.microsoft.com/security/benchmark/azure/overview", domain: "Identity Management" },
  { id: "zero-trust", name: "Zero Trust baseline", version: "Microsoft guidance", publisher: "Microsoft", reference: "Verify explicitly", sourceUrl: "https://learn.microsoft.com/security/zero-trust/zero-trust-overview", domain: "Identity" },
];

const identityPattern = /multi-factor|multifactor|mfa|authentication method|passwordless|legacy authentication/i;

export function buildCloptyxFrameworks(technicalControls: ComplianceControl[]): ComplianceFramework[] {
  const identityControls = technicalControls.filter((control) => identityPattern.test(`${control.title} ${control.category} ${control.recommendation ?? ""}`));
  return frameworkCatalog.map((entry) => {
    const controls = identityControls.map((control) => ({ ...control, id: `${entry.id}-${control.id}`, references: [{ name: entry.reference, url: entry.sourceUrl }], frameworks: [entry.name], objective: `Supporting identity configuration check for ${entry.reference}.`, confidence: "Medium" as const }));
    const passed = controls.filter((control) => control.status === "passed").length; const partial = controls.filter((control) => control.status === "partial").length; const open = controls.filter((control) => control.status === "open").length; const assessed = passed + partial + open; const score = assessed ? Math.round(((passed + partial * 0.5) / assessed) * 100) : null;
    return { id: entry.id, name: entry.name, version: entry.version, description: `Cloptyx supporting technical mapping for ${entry.domain}. This is not a complete framework assessment.`, source: `Cloptyx control mapping based on ${entry.publisher} reference ${entry.reference}`, availability: controls.length ? "partial" : "manual", score, assessmentCoverage: controls.length ? 100 : 0, evidenceCompleteness: calculateEvidenceCompleteness(controls), controls, passed, partial, open, availablePoints: controls.reduce((sum, control) => sum + control.maxScore, 0), achievedPoints: controls.reduce((sum, control) => sum + control.score, 0) };
  });
}

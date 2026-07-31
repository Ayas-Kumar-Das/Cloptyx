import type { ComplianceControl, ComplianceFramework } from "@/lib/graph/types";
import { assessFramework } from "@/lib/frameworks/engine";

export type FrameworkDomain = {
  id: string;
  name: string;
  weight: number;
  evidence: RegExp[];
};

export type FrameworkDefinition = {
  id: string;
  name: string;
  version: string;
  publisher: string;
  reference: string;
  sourceUrl: string;
  domains: FrameworkDomain[];
};

const domain = (id: string, name: string, weight: number, ...evidence: RegExp[]): FrameworkDomain => ({ id, name, weight, evidence });

export const frameworkCatalog: FrameworkDefinition[] = [
  {
    id: "nist-csf-2", name: "NIST Cybersecurity Framework", version: "2.0", publisher: "NIST", reference: "CSF 2.0 Functions and Categories", sourceUrl: "https://www.nist.gov/cyberframework",
    domains: [
      domain("gv", "Govern", 1, /govern|admin|privileg|risk|audit/i),
      domain("id", "Identify", 1, /inventory|asset|application|user|device/i),
      domain("pr", "Protect", 2, /mfa|authentication|conditional access|encrypt|defender|firewall|data loss/i),
      domain("de", "Detect", 1.5, /detect|alert|monitor|audit|logging|safe link|safe attachment/i),
      domain("rs", "Respond", 1, /incident|response|remediat|investigat/i),
      domain("rc", "Recover", 0.75, /recover|backup|restore|retention/i),
    ],
  },
  {
    id: "nist-800-53-r5", name: "NIST SP 800-53", version: "Revision 5", publisher: "NIST", reference: "SP 800-53 Rev. 5 control families", sourceUrl: "https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final",
    domains: [
      domain("ac", "Access Control", 2, /access|guest|session|permission|privileg/i),
      domain("au", "Audit and Accountability", 1.5, /audit|log|monitor/i),
      domain("cm", "Configuration Management", 1, /configuration|baseline|policy|secure score/i),
      domain("ia", "Identification and Authentication", 2, /mfa|authentication|password|identity|fido/i),
      domain("sc", "System and Communications Protection", 1.5, /encrypt|firewall|mail|phishing|defender|network/i),
      domain("si", "System and Information Integrity", 1.5, /malware|vulnerab|update|attack surface|tamper/i),
    ],
  },
  {
    id: "cis-m365", name: "CIS Microsoft 365 Foundations Benchmark", version: "Version managed by CIS", publisher: "Center for Internet Security", reference: "Microsoft 365 Foundations recommendations", sourceUrl: "https://www.cisecurity.org/benchmark/microsoft_365",
    domains: [
      domain("account", "Account and Authentication", 2, /mfa|authentication|password|admin|guest/i),
      domain("exchange", "Exchange Online", 1.5, /exchange|mail|spam|phish|dkim|dmarc|safe link|safe attachment/i),
      domain("sharepoint", "SharePoint and OneDrive", 1, /sharepoint|onedrive|sharing/i),
      domain("teams", "Microsoft Teams", 0.75, /teams|meeting|messaging/i),
      domain("purview", "Microsoft Purview", 1, /audit|retention|sensitivity|data loss|dlp/i),
      domain("defender", "Microsoft Defender", 1.5, /defender|incident|alert|attack surface/i),
    ],
  },
  {
    id: "cis-controls-8", name: "CIS Controls", version: "8.1", publisher: "Center for Internet Security", reference: "CIS Controls v8.1", sourceUrl: "https://www.cisecurity.org/controls",
    domains: [
      domain("inventory", "Inventory and Control", 1, /inventory|application|device|asset/i),
      domain("access", "Access Control Management", 2, /access|mfa|authentication|account|privileg/i),
      domain("config", "Secure Configuration", 1.5, /configuration|baseline|policy|firewall/i),
      domain("data", "Data Protection", 1.5, /encrypt|data loss|dlp|sensitivity|retention/i),
      domain("monitor", "Audit Log Management", 1, /audit|log|monitor|alert/i),
      domain("malware", "Malware Defenses", 1, /malware|antivirus|defender|attack surface/i),
    ],
  },
  {
    id: "iso-27001", name: "ISO 27001", version: "2022", publisher: "ISO", reference: "Annex A controls", sourceUrl: "https://www.iso.org/standard/27001",
    domains: [
      domain("org", "Organizational Controls", 1, /govern|role|admin|supplier|incident/i),
      domain("people", "People Controls", 0.75, /user|training|phish|identity/i),
      domain("physical", "Physical Controls", 0.5, /device|endpoint|mobile/i),
      domain("tech", "Technological Controls", 2, /access|mfa|encrypt|firewall|logging|malware|backup|data loss/i),
    ],
  },
  {
    id: "hipaa-security", name: "HIPAA Security Rule", version: "45 CFR Part 164", publisher: "US Department of Health and Human Services", reference: "45 CFR 164.308, 164.310 and 164.312", sourceUrl: "https://www.hhs.gov/hipaa/for-professionals/security/laws-regulations/index.html",
    domains: [
      domain("admin", "Administrative Safeguards", 1.5, /risk|admin|access review|incident|audit/i),
      domain("physical", "Physical Safeguards", 1, /device|mobile|endpoint|bitlocker/i),
      domain("technical", "Technical Safeguards", 2, /access|authentication|encrypt|audit|integrity|session/i),
      domain("breach", "Detection and Response", 1, /detect|alert|incident|response/i),
    ],
  },
  {
    id: "soc-2", name: "SOC 2", version: "Trust Services Criteria", publisher: "AICPA", reference: "2017 Trust Services Criteria", sourceUrl: "https://www.aicpa-cima.com/topic/audit-assurance/audit-and-assurance-greater-than-soc-2",
    domains: [
      domain("cc6", "Logical and Physical Access", 2, /access|mfa|authentication|privileg|device/i),
      domain("cc7", "System Operations", 1.5, /monitor|detect|incident|malware|alert/i),
      domain("cc8", "Change Management", 1, /configuration|update|change|baseline/i),
      domain("avail", "Availability", 1, /recover|backup|continuity|availability/i),
      domain("conf", "Confidentiality and Privacy", 1.5, /encrypt|data loss|retention|sensitivity|sharing/i),
    ],
  },
  {
    id: "dpdp", name: "DPDP Act", version: "Digital Personal Data Protection Act, 2023", publisher: "Government of India", reference: "Reasonable security safeguards and breach notification", sourceUrl: "https://www.meity.gov.in/data-protection-framework",
    domains: [
      domain("access", "Access Safeguards", 2, /access|mfa|authentication|privileg/i),
      domain("protection", "Personal Data Protection", 2, /encrypt|data loss|dlp|sensitivity|sharing/i),
      domain("retention", "Retention and Erasure", 1, /retention|delete|lifecycle/i),
      domain("breach", "Breach Detection and Response", 1.5, /audit|detect|alert|incident|response/i),
    ],
  },
  {
    id: "microsoft-best-practices", name: "Microsoft Best Practices", version: "Current Microsoft guidance", publisher: "Microsoft", reference: "Microsoft Secure Score and Zero Trust guidance", sourceUrl: "https://learn.microsoft.com/security/zero-trust/",
    domains: [
      domain("identity", "Identity", 2, /mfa|authentication|conditional access|identity|privileg/i),
      domain("endpoint", "Endpoints", 1.5, /device|intune|defender|bitlocker|firewall|attack surface/i),
      domain("apps", "Applications", 1, /application|oauth|service principal|consent/i),
      domain("data", "Data", 1.5, /encrypt|data loss|dlp|sensitivity|retention/i),
      domain("infra", "Infrastructure", 1, /network|firewall|configuration|baseline/i),
      domain("visibility", "Visibility and Automation", 1, /audit|monitor|alert|incident|secure score/i),
    ],
  },
];

export function buildCloptyxFrameworks(technicalControls: ComplianceControl[]): ComplianceFramework[] {
  return frameworkCatalog.map((definition) => assessFramework(definition, technicalControls));
}

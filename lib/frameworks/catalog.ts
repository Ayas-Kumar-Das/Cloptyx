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
      domain("gv", "Govern", 1, /privileg|admin role/i, /risk/i, /audit/i),
      domain("id", "Identify", 1, /application|app registration/i, /user|account/i, /device|endpoint/i),
      domain("pr", "Protect", 2, /mfa|multi.factor authentication/i, /conditional access/i, /encrypt|bitlocker/i, /firewall|defender/i, /data loss|dlp/i),
      domain("de", "Detect", 1.5, /detect|alert/i, /monitor/i, /audit|logging/i, /safe link|safe attachment/i),
      domain("rs", "Respond", 1, /incident|response/i, /remediat/i, /investigat/i),
      domain("rc", "Recover", 0.75, /recover|restore/i, /backup/i, /retention/i),
    ],
  },
  {
    id: "nist-800-53-r5", name: "NIST SP 800-53", version: "Revision 5", publisher: "NIST", reference: "SP 800-53 Rev. 5 control families", sourceUrl: "https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final",
    domains: [
      domain("ac", "Access Control", 2, /conditional access/i, /guest/i, /session/i, /privileg|admin role/i),
      domain("au", "Audit and Accountability", 1.5, /audit/i, /log/i, /monitor/i),
      domain("cm", "Configuration Management", 1, /configuration/i, /baseline/i, /policy/i),
      domain("ia", "Identification and Authentication", 2, /mfa|multi.factor/i, /password/i, /fido|passwordless/i),
      domain("sc", "System and Communications Protection", 1.5, /encrypt|bitlocker/i, /firewall|network/i, /mail|phishing/i),
      domain("si", "System and Information Integrity", 1.5, /malware|antivirus/i, /vulnerab/i, /update/i, /attack surface|tamper/i),
    ],
  },
  {
    id: "cis-m365", name: "CIS Microsoft 365 Foundations Benchmark", version: "Version managed by CIS", publisher: "Center for Internet Security", reference: "Microsoft 365 Foundations recommendations", sourceUrl: "https://www.cisecurity.org/benchmark/microsoft_365",
    domains: [
      domain("account", "Account and Authentication", 2, /mfa|multi.factor/i, /password/i, /admin role|privileg/i, /guest/i),
      domain("exchange", "Exchange Online", 1.5, /exchange|mail/i, /spam|phish/i, /dkim|dmarc/i, /safe link/i, /safe attachment/i),
      domain("sharepoint", "SharePoint and OneDrive", 1, /sharepoint/i, /onedrive/i, /external sharing/i),
      domain("teams", "Microsoft Teams", 0.75, /teams/i, /meeting/i, /messaging/i),
      domain("purview", "Microsoft Purview", 1, /audit/i, /retention/i, /sensitivity/i, /data loss|dlp/i),
      domain("defender", "Microsoft Defender", 1.5, /defender/i, /incident|alert/i, /attack surface/i),
    ],
  },
  {
    id: "cis-controls-8", name: "CIS Controls", version: "8.1", publisher: "Center for Internet Security", reference: "CIS Controls v8.1", sourceUrl: "https://www.cisecurity.org/controls",
    domains: [
      domain("inventory", "Inventory and Control", 1, /application|app registration/i, /device|endpoint/i, /asset|inventory/i),
      domain("access", "Access Control Management", 2, /conditional access/i, /mfa|multi.factor/i, /account/i, /privileg|admin role/i),
      domain("config", "Secure Configuration", 1.5, /configuration/i, /baseline/i, /policy/i, /firewall/i),
      domain("data", "Data Protection", 1.5, /encrypt|bitlocker/i, /data loss|dlp/i, /sensitivity/i, /retention/i),
      domain("monitor", "Audit Log Management", 1, /audit/i, /log/i, /monitor|alert/i),
      domain("malware", "Malware Defenses", 1, /malware|antivirus/i, /defender/i, /attack surface/i),
    ],
  },
  {
    id: "iso-27001", name: "ISO 27001", version: "2022", publisher: "ISO", reference: "Annex A controls", sourceUrl: "https://www.iso.org/standard/27001",
    domains: [
      domain("org", "Organizational Controls", 1, /admin role|privileg/i, /supplier/i, /incident/i, /risk/i),
      domain("people", "People Controls", 0.75, /user|identity/i, /training/i, /phish/i),
      domain("physical", "Physical Controls", 0.5, /device|endpoint/i, /mobile/i, /bitlocker|encrypt/i),
      domain("tech", "Technological Controls", 2, /conditional access/i, /mfa|multi.factor/i, /encrypt/i, /firewall/i, /logging|audit/i, /malware/i, /backup/i, /data loss|dlp/i),
    ],
  },
  {
    id: "hipaa-security", name: "HIPAA Security Rule", version: "45 CFR Part 164", publisher: "US Department of Health and Human Services", reference: "45 CFR 164.308, 164.310 and 164.312", sourceUrl: "https://www.hhs.gov/hipaa/for-professionals/security/laws-regulations/index.html",
    domains: [
      domain("admin", "Administrative Safeguards", 1.5, /risk/i, /admin role|privileg/i, /access review/i, /incident/i, /audit/i),
      domain("physical", "Physical Safeguards", 1, /device|endpoint/i, /mobile/i, /bitlocker/i),
      domain("technical", "Technical Safeguards", 2, /conditional access/i, /authentication|mfa/i, /encrypt/i, /audit/i, /integrity/i, /session/i),
      domain("breach", "Detection and Response", 1, /detect|alert/i, /incident/i, /response/i),
    ],
  },
  {
    id: "soc-2", name: "SOC 2", version: "Trust Services Criteria", publisher: "AICPA", reference: "2017 Trust Services Criteria", sourceUrl: "https://www.aicpa-cima.com/topic/audit-assurance/audit-and-assurance-greater-than-soc-2",
    domains: [
      domain("cc6", "Logical and Physical Access", 2, /conditional access/i, /mfa|multi.factor/i, /privileg|admin role/i, /device|endpoint/i),
      domain("cc7", "System Operations", 1.5, /monitor|detect/i, /incident/i, /malware/i, /alert/i),
      domain("cc8", "Change Management", 1, /configuration/i, /update/i, /change/i, /baseline/i),
      domain("avail", "Availability", 1, /recover|restore/i, /backup/i, /continuity|availability/i),
      domain("conf", "Confidentiality and Privacy", 1.5, /encrypt/i, /data loss|dlp/i, /retention/i, /sensitivity/i, /sharing/i),
    ],
  },
  {
    id: "dpdp", name: "DPDP Act", version: "Digital Personal Data Protection Act, 2023", publisher: "Government of India", reference: "Reasonable security safeguards and breach notification", sourceUrl: "https://www.meity.gov.in/data-protection-framework",
    domains: [
      domain("access", "Access Safeguards", 2, /conditional access/i, /mfa|multi.factor/i, /privileg|admin role/i),
      domain("protection", "Personal Data Protection", 2, /encrypt/i, /data loss|dlp/i, /sensitivity/i, /sharing/i),
      domain("retention", "Retention and Erasure", 1, /retention/i, /delete|erasure/i, /lifecycle/i),
      domain("breach", "Breach Detection and Response", 1.5, /audit/i, /detect|alert/i, /incident/i, /response/i),
    ],
  },
  {
    id: "microsoft-best-practices", name: "Microsoft Best Practices", version: "Current Microsoft guidance", publisher: "Microsoft", reference: "Microsoft Secure Score and Zero Trust guidance", sourceUrl: "https://learn.microsoft.com/security/zero-trust/",
    domains: [
      domain("identity", "Identity", 2, /mfa|multi.factor/i, /conditional access/i, /passwordless|fido/i, /privileg|admin role/i),
      domain("endpoint", "Endpoints", 1.5, /device|intune/i, /defender/i, /bitlocker/i, /firewall/i, /attack surface/i),
      domain("apps", "Applications", 1, /application|app registration/i, /oauth/i, /service principal/i, /consent/i),
      domain("data", "Data", 1.5, /encrypt/i, /data loss|dlp/i, /sensitivity/i, /retention/i),
      domain("infra", "Infrastructure", 1, /network/i, /firewall/i, /configuration/i, /baseline/i),
      domain("visibility", "Visibility and Automation", 1, /audit/i, /monitor/i, /alert/i, /incident/i, /secure score/i),
    ],
  },
];

export function buildCloptyxFrameworks(technicalControls: ComplianceControl[]): ComplianceFramework[] {
  return frameworkCatalog.map((definition) => assessFramework(definition, technicalControls));
}

export type DataState = "ready" | "empty" | "planned" | "permission" | "license" | "unauthenticated" | "throttled" | "error";

export type GraphFailure = {
  state: Exclude<DataState, "ready" | "empty" | "planned">;
  status: number;
  code?: string;
  message: string;
  retryAfterSeconds?: number;
};

export type GraphResult<T> =
  | { ok: true; data: T; fetchedAt: string }
  | { ok: false; error: GraphFailure };

export type GraphCollection<T> = {
  items: T[];
  count: number;
};

export type DashboardMetric = {
  id: string;
  label: string;
  value: string | number | null;
  note?: string;
  state?: DataState;
};

export type DashboardRow = {
  id: string;
  primary: string;
  secondary: string;
  status: string;
  timestamp?: string;
  category?: string;
  correlationId?: string;
  href?: string;
  properties?: Record<string, unknown>;
  raw?: Record<string, unknown>;
  reference?: {
    resource: string;
    endpoint: string;
    documentationUrl?: string;
    portalUrl?: string;
    apiVersion?: "v1.0" | "beta";
    relatedResources?: string[];
  };
};

export type ChartDatum = { name: string; value: number; color?: string };

export type UserInventoryRecord = {
  id: string;
  displayName: string;
  userPrincipalName: string;
  userType: string;
  enabled: boolean;
  licensed: boolean;
  assignedSkus: string[];
  department: string | null;
  jobTitle: string | null;
  createdDateTime: string | null;
  lastSignInDateTime: string | null;
  adminRole: "Unavailable";
};

export type LicenceInventoryRecord = {
  id: string;
  productName: string;
  skuPartNumber: string;
  capabilityStatus: string | null;
  appliesTo: string | null;
  purchased: number | null;
  consumed: number | null;
  available: number | null;
  suspended: number | null;
  warning: number | null;
  lockedOut: number | null;
  utilization: number | null;
  overAssigned: boolean | null;
  trialStatus: "Unavailable";
  trialExpiry: null;
  servicePlans: Array<{ id: string; name: string; provisioningStatus: string | null; appliesTo: string | null }>;
};

export type FindingRecord = {
  id: string;
  title: string;
  severity: "Critical" | "High" | "Significant";
  severitySource: "Cloptyx classification";
  category: string;
  service: string;
  currentState: string;
  expectedState: string;
  evidence: string;
  confidence: "High" | "Medium";
  scoreOpportunity: number;
  businessImpact: string;
  technicalImpact: string;
  recommendedAction: string;
  effort: string | null;
  owner: null;
  dueDate: null;
  affectedResources: string[];
  evidenceStatus: "Available" | "Unavailable";
  status: "Open" | "In progress" | "Resolved" | "Accepted risk";
  firstObserved: string | null;
};

export type RecommendationRecord = {
  id: string;
  title: string;
  priority: "P1" | "P2" | "P3";
  relatedFinding: string;
  service: string;
  category: string;
  expectedBenefit: string;
  scoreOpportunity: number;
  effort: string | null;
  userImpact: string | null;
  licenceRequirement: "Not reported by Microsoft Graph";
  requiredRole: "Not reported by Microsoft Graph";
  implementationLocation: string | null;
  validationMethod: string;
  rollbackConsideration: string;
  status: "Not started";
  relatedFrameworks: string[];
};

export type ComplianceControlStatus = "passed" | "partial" | "open" | "notApplicable" | "manual" | "evidenceUnavailable" | "permissionRequired" | "licenseRequired" | "error";

export type ComplianceControl = {
  id: string;
  title: string;
  references: Array<{ name: string; url?: string }>;
  category: string;
  service: string;
  status: ComplianceControlStatus;
  score: number;
  maxScore: number;
  evidence: string;
  recommendation?: string;
  actionUrl?: string;
  implementationCost?: string;
  userImpact?: string;
  threats: string[];
  frameworks: string[];
  assessmentMethod: "Microsoft Secure Score" | "Microsoft Graph" | "Manual";
  evidenceSource: string;
  evidenceTimestamp: string;
  confidence: "High" | "Medium" | "Low";
  severity: "Critical" | "High" | "Medium" | "Low" | "Informational";
  currentState: string;
  expectedState: string;
  objective?: string;
  businessImpact?: string;
  technicalImpact?: string;
  owner?: string;
  dueDate?: string;
  remediationStatus: "Not started" | "In progress" | "Completed" | "Accepted risk";
  exceptionStatus: "None" | "Requested" | "Approved";
  recommendationLinks: Array<{ label: string; url: string }>;
};

export type ComplianceFramework = {
  id: string;
  name: string;
  score: number | null;
  assessmentCoverage: number | null;
  evidenceCompleteness: number | null;
  controls: ComplianceControl[];
  passed: number;
  partial: number;
  open: number;
  availablePoints: number;
  achievedPoints: number;
  version: string;
  description: string;
  source: string;
  availability: "available" | "partial" | "manual" | "purview" | "license" | "notConfigured" | "comingLater";
};

export type ComplianceEvidenceSource = {
  id: string;
  name: string;
  state: DataState;
  summary: string;
  records: number | null;
};

export type DashboardSectionModel = {
  section: string;
  title: string;
  description: string;
  source: "Microsoft Graph" | "Cloptyx" | "Microsoft Graph + Cloptyx";
  state: DataState;
  message?: string;
  permissionRequirement?: { bundleId: string; bundleName: string; scopes: string[]; feature: string; dataRead: string; adminConsent: boolean; requiredRole: string; requiredLicence: string };
  fetchedAt: string;
  metrics: DashboardMetric[];
  rows: DashboardRow[];
  charts: {
    donut?: { title: string; data: ChartDatum[] };
    bar?: { title: string; data: ChartDatum[] };
    line?: { title: string; data: ChartDatum[] };
  };
  users?: UserInventoryRecord[];
  licences?: LicenceInventoryRecord[];
  findings?: FindingRecord[];
  recommendations?: RecommendationRecord[];
  compliance?: {
    frameworks: ComplianceFramework[];
    technicalControls: ComplianceControl[];
    mappedControls: number;
    scoreHistory: ChartDatum[];
    categories: ChartDatum[];
    services: ChartDatum[];
    evidenceSources: ComplianceEvidenceSource[];
    sourceNote: string;
  };
};

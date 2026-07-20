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
};

export type ChartDatum = { name: string; value: number; color?: string };

export type ComplianceControl = {
  id: string;
  title: string;
  references: Array<{ name: string; url?: string }>;
  category: string;
  service: string;
  status: "passed" | "partial" | "open";
  score: number;
  maxScore: number;
  evidence: string;
  recommendation?: string;
  actionUrl?: string;
  implementationCost?: string;
  userImpact?: string;
  threats: string[];
};

export type ComplianceFramework = {
  id: string;
  name: string;
  score: number | null;
  controls: ComplianceControl[];
  passed: number;
  partial: number;
  open: number;
  availablePoints: number;
  achievedPoints: number;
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
  fetchedAt: string;
  metrics: DashboardMetric[];
  rows: DashboardRow[];
  charts: {
    donut?: { title: string; data: ChartDatum[] };
    bar?: { title: string; data: ChartDatum[] };
    line?: { title: string; data: ChartDatum[] };
  };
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

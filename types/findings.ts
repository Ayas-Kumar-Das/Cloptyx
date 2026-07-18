export type Finding = {
  id: string;
  title: string;
  description: string;
  category: string;
  severity: "critical" | "high" | "medium" | "low" | "informational";
  severitySource: "Microsoft" | "Cloptyx classification" | "Unavailable";
  source: string;
  status: "open" | "accepted" | "remediated" | "notApplicable";
  affectedResources?: number;
  currentValue?: string;
  desiredValue?: string;
  scoreImpact?: number;
  effort?: "low" | "medium" | "high";
  businessImpact?: string;
  recommendation?: string;
  documentationUrl?: string;
  detectedAt?: string;
};

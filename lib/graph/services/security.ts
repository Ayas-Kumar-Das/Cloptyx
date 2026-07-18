import type { NextRequest } from "next/server";
import { graphCollection } from "../client";

export type SecureScore = { id?: string; currentScore?: number; maxScore?: number; createdDateTime?: string; enabledServices?: string[]; averageComparativeScores?: { basis?: string; averageScore?: number }[]; controlScores?: { controlName?: string; score?: number; description?: string }[] };
export type SecureScoreControl = {
  id: string;
  title?: string;
  category?: string;
  maxScore?: number;
  actionType?: string;
  actionUrl?: string;
  remediation?: string;
  remediationImpact?: string;
  threats?: string[];
  deprecated?: boolean;
  service?: string;
  implementationCost?: string;
  userImpact?: string;
  complianceInformation?: Array<{
    certificationName?: string;
    certificationControls?: Array<{ name?: string; url?: string }>;
  }> | null;
};

export const getSecureScores = (request: NextRequest) => graphCollection<SecureScore>(request, "/security/secureScores?$top=30&$orderby=createdDateTime desc", { cacheSeconds: 300 });
export const getSecureScoreControls = (request: NextRequest) => graphCollection<SecureScoreControl>(request, "/security/secureScoreControlProfiles?$top=999", { cacheSeconds: 300 });

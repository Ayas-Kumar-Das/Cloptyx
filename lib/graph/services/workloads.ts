import type { NextRequest } from "next/server";
import { graphCsvReport } from "../client";

const period = "D30";
export const getMailboxUsage = (request: NextRequest) => graphCsvReport(request, `/reports/getMailboxUsageDetail(period='${period}')`);
export const getSharePointUsage = (request: NextRequest) => graphCsvReport(request, `/reports/getSharePointSiteUsageDetail(period='${period}')`);
export const getOneDriveUsage = (request: NextRequest) => graphCsvReport(request, `/reports/getOneDriveUsageAccountDetail(period='${period}')`);
export const getTeamsUsage = (request: NextRequest) => graphCsvReport(request, `/reports/getTeamsTeamActivityDetail(period='${period}')`);

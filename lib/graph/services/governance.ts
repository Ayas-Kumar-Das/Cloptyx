import type { NextRequest } from "next/server";
import { graphCollection } from "../client";

export type Domain = { id: string; isDefault?: boolean; isVerified?: boolean; authenticationType?: string };
export type SubscribedSku = { id?: string; skuId?: string; skuPartNumber?: string; consumedUnits?: number; prepaidUnits?: { enabled?: number; suspended?: number; warning?: number } };

export const getDomains = (request: NextRequest) => graphCollection<Domain>(request, "/domains?$select=id,isDefault,isVerified,authenticationType");
export const getSubscribedSkus = (request: NextRequest) => graphCollection<SubscribedSku>(request, "/subscribedSkus?$select=id,skuId,skuPartNumber,consumedUnits,prepaidUnits");

import type { SubscribedSku } from "../graph/services/governance";
import type { LicenceInventoryRecord } from "../graph/types";

const skuNames: Record<string, string> = {
  ENTERPRISEPACK: "Office 365 E3",
  ENTERPRISEPREMIUM: "Office 365 E5",
  SPE_E3: "Microsoft 365 E3",
  SPE_E5: "Microsoft 365 E5",
  STANDARDPACK: "Office 365 E1",
  M365_BUSINESS_PREMIUM: "Microsoft 365 Business Premium",
  O365_BUSINESS_PREMIUM: "Microsoft 365 Business Standard",
  O365_BUSINESS_ESSENTIALS: "Microsoft 365 Business Basic",
  EMS: "Enterprise Mobility + Security E3",
  EMSPREMIUM: "Enterprise Mobility + Security E5",
};

const unit = (value: unknown) => typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;

export function buildLicenceInventory(skus: SubscribedSku[]): LicenceInventoryRecord[] {
  return skus.map((sku, index) => {
    const enabled = unit(sku.prepaidUnits?.enabled);
    const suspended = unit(sku.prepaidUnits?.suspended);
    const warning = unit(sku.prepaidUnits?.warning);
    const lockedOut = unit(sku.prepaidUnits?.lockedOut);
    const consumed = unit(sku.consumedUnits);
    const units = [enabled, suspended, warning, lockedOut];
    const purchased = units.every((value) => value === null) ? null : units.reduce<number>((sum, value) => sum + (value ?? 0), 0);
    const available = enabled === null || consumed === null ? null : Math.max(0, enabled - consumed);
    const utilization = enabled && consumed !== null ? Math.round((consumed / enabled) * 100) : null;
    const skuPartNumber = sku.skuPartNumber ?? "Unnamed SKU";
    return {
      id: sku.id ?? sku.skuId ?? `${skuPartNumber}-${index}`,
      productName: skuNames[skuPartNumber] ?? skuPartNumber,
      skuPartNumber,
      capabilityStatus: sku.capabilityStatus ?? null,
      appliesTo: sku.appliesTo ?? null,
      purchased,
      consumed,
      available,
      suspended,
      warning,
      lockedOut,
      utilization,
      overAssigned: enabled === null || consumed === null ? null : consumed > enabled,
      trialStatus: "Unavailable",
      trialExpiry: null,
      servicePlans: (sku.servicePlans ?? []).map((plan, planIndex) => ({ id: plan.servicePlanId ?? `${skuPartNumber}-${planIndex}`, name: plan.servicePlanName ?? "Unnamed service plan", provisioningStatus: plan.provisioningStatus ?? null, appliesTo: plan.appliesTo ?? null })),
    };
  });
}

export function sumKnownLicenceUnits(licences: LicenceInventoryRecord[], field: "purchased" | "consumed" | "available" | "suspended" | "warning") {
  return licences.every((item) => item[field] === null) ? null : licences.reduce((sum, item) => sum + (item[field] ?? 0), 0);
}

import { getStorefrontGuide } from "@/features/storefront/server";
export type MarketplaceQuery = Record<string, string | string[] | undefined>;
export function single(query: MarketplaceQuery, key: string) {
  return typeof query[key] === "string" ? query[key] : undefined;
}
export async function getMarketplaceReferral(query: MarketplaceQuery) {
  const ref = single(query, "ref");
  const guide = ref ? await getStorefrontGuide(ref) : null;
  return guide?.status === "approved" ? guide.referralCode : undefined;
}

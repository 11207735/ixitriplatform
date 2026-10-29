import type { ShopDesign } from "@/features/platform/shop-catalog";
import type { StorefrontGuide, StorefrontProduct } from "./types";
export function normalizeSharedGuideCode(input: string) {
  const code = input.trim().toUpperCase();
  return /^(?:GUIDE|DEMO)_[A-Z0-9]{3,32}$/.test(code) ? code : null;
}
export interface PublicShopCollection {
  id: string;
  title: string;
  description: string;
  translations?: import("@/features/platform/shop-catalog").ShopCollection["translations"];
  image: string;
  productIds: string[];
}
export interface SharedStorefrontSnapshot {
  revision: number;
  guide: StorefrontGuide;
  products: StorefrontProduct[];
  design?: ShopDesign;
  collections: PublicShopCollection[];
  settings: { name: string; supportEmail: string };
}

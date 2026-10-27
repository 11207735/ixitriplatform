import { catalogProducts } from "./catalog";
import type { Guide, Product } from "@/domain/types";
export const demoGuide: Guide = {
  id: "demo-abde",
  name: "Abdelilah",
  city: "Marrakech",
  status: "approved",
  promoCode: "GUIDE_ABDE",
  referralCode: "GUIDE_ABDE",
};
// Legacy Phase 01 card adapter; all merchandising fields come from the catalog.
export const products: readonly Product[] = catalogProducts
  .filter((item) => ["IX-P001", "IX-P002", "IX-P003"].includes(item.id))
  .map((source) => ({
    id: source.id,
    title: source.title,
    subtitle: source.description,
    city: source.destinations?.[0] ?? "Morocco",
    category: source.category,
    price: source.price,
    productType: source.productType,
    accent: source.cover,
    etsyListingId: null,
    etsyShopId: null,
    etsyUrl: null,
    commissionPolicyId: null,
  }));

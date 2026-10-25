import "server-only";
import type { VerifiedStoreCoupon } from "@/features/storefront/types";
/** No real Etsy listing destinations have been supplied. Synthetic URLs must never be activated. */
export const approvedEtsyDestinations: Readonly<Record<string, string>> = {};
/** Authentic verification must precede configuration; no simulated verified coupons. */
export const verifiedStoreCoupons: readonly VerifiedStoreCoupon[] = [];

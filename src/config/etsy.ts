import "server-only";
import type { VerifiedStoreCoupon } from "@/features/storefront/types";
/** Authentic verification must precede configuration; no simulated verified coupons. */
export const verifiedStoreCoupons: readonly VerifiedStoreCoupon[] = [];

import type {
  CommissionStatus,
  CouponStatus,
  Guide,
  GuideCodeRegistration,
  GuideStatus,
  Money,
  PayoutRequest,
} from "@/domain/types";
import type {
  CatalogLanguage,
  CatalogProduct,
} from "@/features/products/catalog";
export type GuideApprovalStatus = GuideStatus | "rejected";
export type GuideReferralCode = GuideCodeRegistration["normalizedCode"];
export type GuidePromoCode = GuideReferralCode;
export type GuidePayoutMethod = "bank_transfer" | "mobile_wallet";
export interface MaskedPayoutDetails {
  readonly method: GuidePayoutMethod;
  readonly providerLabel: string;
  readonly accountHolder: string;
  readonly maskedIdentifier: string;
  readonly dataMode: "demo" | "server";
}
export interface GuideProfile extends Omit<Guide, "status"> {
  email: string;
  phone: string;
  preferredLanguage: CatalogLanguage;
  status: GuideApprovalStatus;
  readonly referralCode: GuideReferralCode;
  readonly promoCode: GuidePromoCode;
  readonly payout: MaskedPayoutDetails;
  readonly createdAt: string;
}
/** Noncredential contract only. Passwords and raw payout identifiers belong to secure server/Auth requests, never mock state. */
export interface GuideRegistrationDraft {
  fullName: string;
  email: string;
  phone: string;
  preferredLanguage: CatalogLanguage;
  preferredPayoutMethod: GuidePayoutMethod;
}
/** Server-provided projection in production; demo is a fixed illustrative snapshot. */
export interface GuideDashboardMetrics {
  readonly dataMode: "demo" | "server";
  readonly totalVisits: number;
  readonly outboundClicks: number;
  readonly verifiedSales: number;
  readonly currentUnpaid: Money;
  readonly lifetimeEarnings: Money;
}
export interface GuideCommissionTransaction {
  readonly id: string;
  readonly date: string;
  readonly productId: string;
  readonly etsyOrderReference: string;
  readonly commission: Money;
  readonly status: Extract<
    CommissionStatus,
    "pending" | "available" | "reversed" | "paid"
  >;
}
export type GuidePayoutRequest = Pick<
  PayoutRequest,
  "id" | "guideId" | "amount" | "requestedAt" | "status"
>;
export interface GuideProductCatalogItem {
  readonly product: CatalogProduct;
  readonly couponStatus: CouponStatus;
}

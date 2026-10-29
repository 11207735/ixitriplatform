/** Phase 01 contracts only. Authorization and financial invariants need server enforcement. */
export type Locale = "en" | "fr" | "es";
export type CurrencyCode = string; // Future validator: supported ISO 4217 codes.
export interface Money {
  readonly amountMinor: number;
  readonly currency: CurrencyCode;
}
export type GuideStatus = "pending" | "approved" | "suspended";
export interface Guide {
  id: string;
  name: string;
  city: string;
  status: GuideStatus;
  promoCode: string;
  referralCode: string;
}
/** Permanent registry: never delete/reassign a code, even after retirement. */
export interface GuideCodeRegistration {
  readonly id: string;
  readonly guideId: string;
  readonly normalizedCode: string;
  readonly assignedAt: string;
  retiredAt: string | null;
  replacedByCodeId: string | null;
}
export type CouponStatus = "unverified" | "verified" | "inactive";
export interface EtsyCouponVerification {
  shopId: string;
  codeRegistrationId: string;
  status: CouponStatus;
  verifiedAt: string | null;
  evidenceReference: string | null;
  applicableListingIds: readonly string[];
  expiresAt: string | null;
}
export type ProductType = "digital" | "physical";
export interface Product {
  productType: ProductType;
  id: string;
  title: string;
  subtitle: string;
  city: string;
  category: string;
  price: Money;
  etsyListingId: string | null;
  etsyShopId: string | null;
  etsyUrl: string | null;
  commissionPolicyId: string | null;
  accent: string;
}
export interface ReferralVisit {
  id: string;
  codeRegistrationId: string;
  locale: Locale;
  visitedAt: string;
}
export interface OutboundReferralClick {
  id: string;
  visitId: string;
  productId: string;
  codeRegistrationId: string;
  clickedAt: string;
}
/** Authentic evidence must be checked against Etsy, not accepted from typed claims. */
export interface EtsyOrderEvidence {
  readonly id: string;
  readonly source: "etsy_order_export" | "etsy_receipt" | "supported_etsy_api";
  readonly privateArtifactReference: string;
  readonly sha256: string;
  readonly obtainedAt: string;
  readonly verifiedByAdminId: string | null;
  readonly verifiedAt: string | null;
}
export type VerificationStatus =
  "awaiting_evidence" | "under_review" | "verified" | "rejected";
export type OrderStatus = "completed" | "refunded" | "canceled" | "disputed";
export type CommissionStatus =
  | "not_created"
  | "pending"
  | "available"
  | "payout_requested"
  | "paid"
  | "reversed";
export interface ReconciledOrder {
  readonly id: string;
  readonly etsyShopId: string;
  readonly etsyOrderId: string;
  appliedPromoCode: string;
  codeRegistrationId: string | null;
  attributedGuideId: string | null;
  orderedAt: string;
  orderAmount: Money;
  orderStatus: OrderStatus;
  verificationStatus: VerificationStatus;
  evidenceIds: readonly string[];
  lines: readonly ReconciledOrderLine[];
}
export interface ReconciledOrderLine {
  readonly etsyLineItemId: string;
  productId: string;
  quantity: number;
  orderLineAmount: Money;
  commissionAmount: Money | null;
  commissionPolicyId: string | null;
  commissionStatus: CommissionStatus;
}
/** Administrator-configured, versioned and snapshotted when a commission is earned. */
export interface CommissionPolicy {
  readonly id: string;
  readonly productId: string;
  readonly version: number;
  readonly fixedPerLine: Money;
  readonly settlementDelayDays: number;
  readonly refundReviewRule: string;
  readonly effectiveAt: string;
}
export interface CommissionLedgerEntry {
  readonly id: string;
  readonly guideId: string;
  readonly orderId: string;
  readonly etsyShopId: string;
  readonly etsyOrderId: string;
  readonly etsyLineItemId: string;
  readonly kind:
    | "earned"
    | "settled"
    | "reversal"
    | "payout_reserved"
    | "payout_released"
    | "paid";
  readonly amount: Money;
  readonly bucket: "pending" | "available" | "reserved" | "paid";
  readonly commissionPolicyId: string;
  readonly idempotencyKey: string;
  readonly reversesEntryId: string | null;
  readonly transferGroupId: string | null;
  readonly createdAt: string;
  readonly actorId: string;
  readonly reason: string;
}
/** Server-derived, per currency; do not aggregate unlike currencies. */
export interface GuideWalletSummary {
  guideId: string;
  currency: CurrencyCode;
  pendingMinor: number;
  availableMinor: number;
  lifetimeEarnedMinor: number;
  payoutRequestedMinor: number;
  paidOutMinor: number;
  reversedMinor: number;
}
export interface PayoutRequest {
  readonly id: string;
  readonly guideId: string;
  readonly amount: Money;
  readonly idempotencyKey: string;
  readonly requestedAt: string;
  status: "requested" | "approved" | "rejected" | "paid";
}
export interface AdminAuditEvent {
  readonly id: string;
  readonly adminId: string;
  readonly action: string;
  readonly entityId: string;
  readonly reason: string;
  readonly before: unknown;
  readonly after: unknown;
  readonly createdAt: string;
}

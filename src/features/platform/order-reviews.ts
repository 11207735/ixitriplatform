import type { DemoOrder } from "@/features/admin/types";
import type { PlatformState } from "./store";
import { businessDate } from "./payout-schedule";

export type OrderReview = DemoOrder & {
  createdAt: string;
  updatedAt: string;
  reviewedAt?: string;
  reviewedBy?: "admin";
};
export type OrderReviewInput = Pick<
  OrderReview,
  | "id"
  | "shopId"
  | "lineId"
  | "productId"
  | "code"
  | "amount"
  | "date"
  | "evidence"
>;

export function validOrderReview(value: unknown): value is OrderReview {
  if (!value || typeof value !== "object") return false;
  const row = value as OrderReview;
  return (
    [row.id, row.shopId, row.lineId].every(
      (id) => typeof id === "string" && /^\d{1,30}$/.test(id),
    ) &&
    typeof row.productId === "string" &&
    row.productId.length <= 80 &&
    typeof row.code === "string" &&
    row.code.length <= 64 &&
    typeof row.guideId === "string" &&
    row.guideId.length <= 80 &&
    [row.amount, row.commission].every(
      (money) =>
        money &&
        Number.isSafeInteger(money.amountMinor) &&
        money.amountMinor >= 0 &&
        ["USD", "EUR", "MAD"].includes(money.currency),
    ) &&
    row.amount.amountMinor > 0 &&
    typeof row.date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(row.date) &&
    Number.isFinite(Date.parse(row.date)) &&
    new Date(row.date).toISOString().slice(0, 10) === row.date &&
    typeof row.evidence === "string" &&
    row.evidence.trim().length >= 10 &&
    row.evidence.length <= 1000 &&
    typeof row.reason === "string" &&
    row.reason.length <= 1000 &&
    [row.createdAt, row.updatedAt].every(
      (date) => typeof date === "string" && Number.isFinite(Date.parse(date)),
    ) &&
    ["awaiting_evidence", "under_review", "verified", "rejected"].includes(
      row.status,
    ) &&
    (row.status !== "verified" ||
      (row.reviewedBy === "admin" &&
        typeof row.reviewedAt === "string" &&
        Number.isFinite(Date.parse(row.reviewedAt))))
  );
}

export function createOrderReview(
  state: PlatformState,
  input: OrderReviewInput,
  now = new Date().toISOString(),
): PlatformState {
  if (!input || typeof input !== "object")
    throw new Error("Enter valid order details.");
  const guide = state.guides.find(
    (guide) => guide.code === input.code?.trim().toUpperCase(),
  );
  const product = state.products.find(
    (product) => product.id === input.productId,
  );
  if (
    !guide ||
    guide.status !== "approved" ||
    !product ||
    product.status !== "active"
  )
    throw new Error(
      "Choose an active product and an approved guide’s promo code.",
    );
  const row: OrderReview = {
    id: input.id,
    shopId: input.shopId,
    lineId: input.lineId,
    productId: product.id,
    code: guide.code,
    guideId: guide.id,
    amount: input.amount,
    date: input.date,
    evidence: input.evidence?.trim(),
    commission: { ...product.commission },
    status: "awaiting_evidence",
    reason: "Authentic purchase evidence requires authorized manual review.",
    createdAt: now,
    updatedAt: now,
  };
  if (!validOrderReview(row) || row.date > businessDate(new Date(now)))
    throw new Error(
      "Provide valid order IDs, amount, past purchase date and an authentic evidence reference (10–1,000 characters).",
    );
  const reviews = state.orderReviews ?? [];
  if (
    reviews.some((order) => order.shopId === row.shopId && order.id === row.id)
  )
    throw new Error(
      "This shop/order already exists. Review the existing record.",
    );
  return {
    ...state,
    orderReviews: [row, ...reviews],
    audit: [
      {
        id: crypto.randomUUID(),
        action: "Order review created",
        entity: `${row.shopId}/${row.id}`,
        reason: row.reason,
        date: now,
      },
      ...state.audit,
    ],
  };
}

export type OrderReviewDecision = {
  shopId: string;
  id: string;
  expectedUpdatedAt: string;
  status: "under_review" | "verified" | "rejected";
  reason: string;
  purchaseEvidenceReviewed?: boolean;
};
export function reviewOrder(
  state: PlatformState,
  input: OrderReviewDecision,
): PlatformState {
  if (!input || typeof input !== "object")
    throw new Error("Choose an order to review.");
  const previous = state.orderReviews?.find(
    (order) => order.shopId === input.shopId && order.id === input.id,
  );
  if (!previous || previous.updatedAt !== input.expectedUpdatedAt)
    throw new Error(
      "This order changed or no longer exists. Reload before reviewing it.",
    );
  if (
    !["under_review", "verified", "rejected"].includes(input.status) ||
    typeof input.reason !== "string" ||
    input.reason.trim().length < 10 ||
    input.reason.length > 1000
  )
    throw new Error(
      "Choose a review status and explain your decision (10–1,000 characters).",
    );
  if (input.status === "verified" && input.purchaseEvidenceReviewed !== true)
    throw new Error(
      "Review authentic purchase evidence before manually verifying an Etsy order.",
    );
  const now = new Date(
    Math.max(Date.now(), Date.parse(previous.updatedAt) + 1),
  ).toISOString();
  const row: OrderReview = {
    ...previous,
    status: input.status,
    reason: input.reason.trim(),
    updatedAt: now,
    reviewedBy: "admin",
    reviewedAt: now,
  };
  // Order review never credits a wallet. Sale confirmations are a separate, evidence-reviewed action.
  return {
    ...state,
    orderReviews: state.orderReviews!.map((order) =>
      order === previous ? row : order,
    ),
    audit: [
      {
        id: crypto.randomUUID(),
        action: `Order ${row.status}`,
        entity: `${row.shopId}/${row.id}`,
        reason: row.reason,
        date: now,
      },
      ...state.audit,
    ],
  };
}

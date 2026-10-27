import type { PlatformState } from "./store";
import { guideBalances } from "./transfers";

export type SaleConfirmation = {
  id: string;
  guideId: string;
  promoCode: string;
  quantity: number;
  unitAmountMinor: number;
  totalAmountMinor: number;
  currency: string;
  productId?: string;
  productTitle?: string;
  reference: string;
  note: string;
  confirmedAt: string;
  updatedAt?: string;
  purchaseEvidence?: {
    reference: string;
    reviewedAt: string;
    reviewedBy: "admin";
  };
};
export type SaleConfirmationInput = {
  id: string;
  promoCode: string;
  quantity: number;
  unitAmountMinor: number;
  productId?: string;
  reference?: string;
  note?: string;
  evidenceReference?: string;
  purchaseEvidenceReviewed?: boolean;
};

function validateSaleInput(input: SaleConfirmationInput) {
  if (
    !input ||
    typeof input !== "object" ||
    typeof input.id !== "string" ||
    !/^[a-zA-Z0-9-]{16,80}$/.test(input.id) ||
    typeof input.promoCode !== "string" ||
    !Number.isSafeInteger(input.quantity) ||
    input.quantity < 1 ||
    input.quantity > 1000 ||
    !Number.isSafeInteger(input.unitAmountMinor) ||
    input.unitAmountMinor < 1 ||
    input.unitAmountMinor > 1_000_000 ||
    (input.reference !== undefined && typeof input.reference !== "string") ||
    (input.note !== undefined && typeof input.note !== "string")
  )
    throw new Error(
      "Choose a guide, a whole sale quantity, and a positive commission amount.",
    );
}
const amount = (minor: number, currency = "USD") =>
  new Intl.NumberFormat("en", { style: "currency", currency }).format(
    minor / 100,
  );
function saleMessageBody(sale: SaleConfirmation) {
  return `${sale.quantity} ${sale.quantity === 1 ? "sale" : "sales"} confirmed by Admin using your promo code ${sale.promoCode}.${sale.productTitle ? ` Product: ${sale.productTitle}.` : ""} ${amount(sale.unitAmountMinor, sale.currency)} per sale · total guide earnings ${amount(sale.totalAmountMinor, sale.currency)} ${sale.currency}. Confirmed ${new Date(sale.confirmedAt).toLocaleString("en", { timeZone: "Africa/Casablanca", dateStyle: "medium", timeStyle: "short" })} (Casablanca).${sale.reference ? ` Order reference: ${sale.reference}.` : ""}${sale.note ? ` ${sale.note}` : ""} Earnings are pending payout review.`;
}
export class SaleConflictError extends Error {}
export type SaleHistoryInput = {
  id: string;
  expectedUpdatedAt: string;
  quantity?: number;
  unitAmountMinor?: number;
  reference?: string;
  note?: string;
};
function findHistorySale(state: PlatformState, input: SaleHistoryInput) {
  if (!input || typeof input.id !== "string")
    throw new Error("Select a sale confirmation.");
  const sale = state.saleConfirmations?.find((item) => item.id === input.id);
  if (!sale) throw new Error("This sale confirmation no longer exists.");
  if (
    typeof input.expectedUpdatedAt !== "string" ||
    input.expectedUpdatedAt !== (sale.updatedAt ?? sale.confirmedAt)
  )
    throw new SaleConflictError(
      "This sale was changed by another administrator. Reload the history before trying again.",
    );
  return sale;
}
function adjustGuideTotals(
  state: PlatformState,
  sale: SaleConfirmation,
  quantityDelta: number,
  amountDelta: number,
) {
  if (!state.guides.some((guide) => guide.id === sale.guideId))
    throw new Error("The guide for this sale no longer exists.");
  return state.guides.map((guide) => {
    if (guide.id !== sale.guideId) return guide;
    if (
      amountDelta < 0 &&
      guideBalances(
        guide,
        state.transfers,
        state.saleConfirmations,
        sale.currency,
      ).unpaid < -amountDelta
    )
      throw new Error(
        "This correction would remove earnings already paid to the guide. Review the transfer history first.",
      );
    const sales = guide.sales + quantityDelta;
    const lifetime = {
      ...guide.lifetime,
      amountMinor:
        guide.lifetime.amountMinor +
        (guide.lifetime.currency === sale.currency ? amountDelta : 0),
    };
    const pending = {
      ...guide.pending,
      amountMinor:
        guide.pending.amountMinor +
        (guide.pending.currency === sale.currency ? amountDelta : 0),
    };
    if (
      ![sales, lifetime.amountMinor, pending.amountMinor].every(
        (value) => Number.isSafeInteger(value) && value >= 0,
      )
    )
      throw new Error(
        "This correction exceeds the guide’s remaining sales or pending earnings. Review payout records before changing this sale.",
      );
    return { ...guide, sales, lifetime, pending };
  });
}
export function editGuideSale(
  state: PlatformState,
  input: SaleHistoryInput,
): PlatformState {
  const previous = findHistorySale(state, input);
  const values = {
    ...input,
    promoCode: previous.promoCode,
    quantity: input.quantity!,
    unitAmountMinor: input.unitAmountMinor!,
  };
  validateSaleInput(values);
  const reference = (input.reference ?? "").trim();
  const note = (input.note ?? "").trim();
  if (reference.length > 120 || note.length > 1000)
    throw new Error(
      "Keep the reference under 120 characters and the note under 1,000 characters.",
    );
  if (
    reference &&
    state.saleConfirmations?.some(
      (sale) =>
        sale.id !== previous.id &&
        sale.reference.toLowerCase() === reference.toLowerCase(),
    )
  )
    throw new Error(
      "A sale with this order reference has already been confirmed.",
    );
  const updatedAt = new Date(
    Math.max(
      Date.now(),
      Date.parse(previous.updatedAt ?? previous.confirmedAt) + 1,
    ),
  ).toISOString();
  const sale: SaleConfirmation = {
    ...previous,
    quantity: values.quantity,
    unitAmountMinor: values.unitAmountMinor,
    totalAmountMinor: values.quantity * values.unitAmountMinor,
    reference,
    note,
    updatedAt,
  };
  return {
    ...state,
    guides: adjustGuideTotals(
      state,
      previous,
      sale.quantity - previous.quantity,
      sale.totalAmountMinor - previous.totalAmountMinor,
    ),
    saleConfirmations: state.saleConfirmations!.map((item) =>
      item.id === sale.id ? sale : item,
    ),
    messages: state.messages.map((message) =>
      message.saleConfirmationId === sale.id || message.id === `sale-${sale.id}`
        ? { ...message, body: saleMessageBody(sale) }
        : message,
    ),
    audit: [
      {
        id: crypto.randomUUID(),
        action: "Admin sale edited",
        entity: sale.id,
        date: updatedAt,
        reason: `${sale.promoCode} · ${previous.quantity} → ${sale.quantity} sales · ${amount(previous.totalAmountMinor, sale.currency)} → ${amount(sale.totalAmountMinor, sale.currency)}`,
      },
      ...state.audit,
    ],
  };
}
export function deleteGuideSale(
  state: PlatformState,
  input: SaleHistoryInput,
): PlatformState {
  const sale = findHistorySale(state, input);
  return {
    ...state,
    guides: adjustGuideTotals(
      state,
      sale,
      -sale.quantity,
      -sale.totalAmountMinor,
    ),
    saleConfirmations: state.saleConfirmations!.filter(
      (item) => item.id !== sale.id,
    ),
    messages: state.messages.filter(
      (message) =>
        message.saleConfirmationId !== sale.id &&
        message.id !== `sale-${sale.id}`,
    ),
    audit: [
      {
        id: crypto.randomUUID(),
        action: "Admin sale deleted",
        entity: sale.id,
        date: new Date().toISOString(),
        reason: `${sale.promoCode} · ${sale.quantity} sales · ${amount(sale.totalAmountMinor, sale.currency)} removed from confirmed totals`,
      },
      ...state.audit,
    ],
  };
}

export function confirmGuideSale(
  state: PlatformState,
  input: SaleConfirmationInput,
  now = new Date().toISOString(),
): PlatformState {
  if (!input || typeof input !== "object")
    throw new Error("Invalid sale confirmation.");
  // Replay the saved snapshot even if the product policy has changed since the request.
  const saved = state.saleConfirmations?.find((sale) => sale.id === input.id);
  const product = input.productId
    ? state.products.find((item) => item.id === input.productId)
    : undefined;
  if (input.productId && !saved && (!product || product.status !== "active"))
    throw new Error("Choose an active product.");
  const currency = saved?.currency ?? product?.commission.currency ?? "USD";
  input = {
    ...input,
    unitAmountMinor: input.productId
      ? (saved?.unitAmountMinor ??
        product?.commission.amountMinor ??
        input.unitAmountMinor)
      : input.unitAmountMinor,
  };
  validateSaleInput(input);
  const code = input.promoCode.trim().toUpperCase();
  const guide = state.guides.find((item) => item.code === code);
  if (!guide || guide.status !== "approved")
    throw new Error("Select the exact promo code of an approved guide.");
  const reference = (input.reference ?? "").trim();
  const note = (input.note ?? "").trim();
  if (reference.length > 120 || note.length > 1000)
    throw new Error(
      "Keep the reference under 120 characters and the note under 1,000 characters.",
    );
  if (
    state.audit.some(
      (entry) =>
        entry.action === "Admin sale deleted" && entry.entity === input.id,
    )
  )
    throw new Error(
      "This confirmation was deleted. Start a new sale confirmation.",
    );
  const confirmations = state.saleConfirmations ?? [];
  const existing = confirmations.find((sale) => sale.id === input.id);
  if (existing) {
    if (
      existing.guideId !== guide.id ||
      existing.productId !== input.productId ||
      existing.quantity !== input.quantity ||
      existing.unitAmountMinor !== input.unitAmountMinor ||
      existing.reference !== reference ||
      existing.note !== note
    )
      throw new Error(
        "This confirmation request was already used. Reload before recording another sale.",
      );
    return state;
  }
  if (
    input.purchaseEvidenceReviewed !== true ||
    typeof input.evidenceReference !== "string" ||
    input.evidenceReference.trim().length < 10 ||
    input.evidenceReference.trim().length > 1000
  )
    throw new Error(
      "Review authentic purchase evidence and provide its reference before confirming a sale.",
    );
  if (
    reference &&
    confirmations.some(
      (sale) => sale.reference.toLowerCase() === reference.toLowerCase(),
    )
  )
    throw new Error(
      "A sale with this order reference has already been confirmed.",
    );
  const total = input.quantity * input.unitAmountMinor;
  if (
    ![
      guide.sales + input.quantity,
      ...(guide.lifetime.currency === currency
        ? [guide.lifetime.amountMinor + total]
        : []),
      ...(guide.pending.currency === currency
        ? [guide.pending.amountMinor + total]
        : []),
    ].every(Number.isSafeInteger)
  )
    throw new Error(
      "This confirmation would exceed the supported earnings total.",
    );
  const sale: SaleConfirmation = {
    id: input.id,
    guideId: guide.id,
    promoCode: code,
    quantity: input.quantity,
    unitAmountMinor: input.unitAmountMinor,
    totalAmountMinor: total,
    currency,
    ...(product ? { productId: product.id, productTitle: product.title } : {}),
    reference,
    note,
    confirmedAt: now,
    purchaseEvidence: {
      reference: input.evidenceReference.trim(),
      reviewedAt: now,
      reviewedBy: "admin",
    },
  };
  return {
    ...state,
    saleConfirmations: [sale, ...confirmations],
    guides: state.guides.map((item) =>
      item.id !== guide.id
        ? item
        : {
            ...item,
            sales: item.sales + sale.quantity,
            lifetime:
              item.lifetime.currency === currency
                ? {
                    ...item.lifetime,
                    amountMinor: item.lifetime.amountMinor + total,
                  }
                : item.lifetime,
            pending:
              item.pending.currency === currency
                ? {
                    ...item.pending,
                    amountMinor: item.pending.amountMinor + total,
                  }
                : item.pending,
          },
    ),
    messages: [
      {
        id: `sale-${sale.id}`,
        title: "Confirmation sells",
        recipients: [guide.id],
        date: now,
        kind: "sale",
        saleConfirmationId: sale.id,
        body: saleMessageBody(sale),
      },
      ...state.messages,
    ],
    audit: [
      {
        id: `sale-${sale.id}`,
        action: "Admin sale confirmed",
        entity: sale.id,
        date: now,
        reason: `${code} · ${sale.quantity} × ${amount(sale.unitAmountMinor, currency)} · ${amount(total, currency)}${reference ? ` · ${reference}` : ""}`,
      },
      ...state.audit,
    ],
  };
}

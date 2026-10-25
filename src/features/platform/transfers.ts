import { businessDate, monthlyPayoutDate } from "./payout-schedule";
import type { Money } from "@/domain/types";
import type { AdminGuide } from "@/features/admin/types";
import type { PlatformState } from "./store";
import type { SaleConfirmation } from "./sale-confirmations";

export type BankTransfer = {
  id: string;
  guideId: string;
  amount: Money;
  status: "processing" | "paid" | "failed";
  paidAt: string;
  bankName: string;
  accountLastFour: string;
  reference: string;
  note: string;
  createdAt: string;
  updatedAt: string;
};

export function guideWalletCurrencies(
  guide: AdminGuide,
  sales: SaleConfirmation[] = [],
) {
  return [
    ...new Set([
      guide.lifetime.currency,
      ...sales
        .filter((sale) => sale.guideId === guide.id)
        .map((sale) => sale.currency),
    ]),
  ];
}

export function defaultTransferReference(
  guide: AdminGuide,
  transfers: BankTransfer[],
) {
  const name = guide.name
    .replace(/\s*· Demo$/, "")
    .trim()
    .toUpperCase()
    .replace(/[^\p{L}\p{N}]+/gu, "_")
    .replace(/^_|_$/g, "");
  return `GUIDE_${name}_${transfers.filter((transfer) => transfer.guideId === guide.id).length + 1}`;
}

export function guideBalances(
  guide: AdminGuide,
  transfers: BankTransfer[],
  sales: SaleConfirmation[] = [],
  currency = guide.lifetime.currency,
) {
  const native = currency === guide.lifetime.currency;
  const recordedPaid = transfers
    .filter(
      (t) =>
        t.guideId === guide.id &&
        t.status === "paid" &&
        t.amount.currency === currency,
    )
    .reduce((sum, t) => sum + t.amount.amountMinor, 0);
  const confirmed = sales
    .filter((sale) => sale.guideId === guide.id && sale.currency === currency)
    .reduce((sum, sale) => sum + sale.totalAmountMinor, 0);
  const availableBefore = native ? guide.available.amountMinor : 0;
  const pendingBefore = native ? guide.pending.amountMinor : confirmed;
  const available = Math.max(0, availableBefore - recordedPaid);
  const pending = Math.max(
    0,
    pendingBefore - Math.max(0, recordedPaid - availableBefore),
  );
  const baselinePaid = native
    ? (guide.paidOut?.amountMinor ??
      Math.max(
        0,
        guide.lifetime.amountMinor -
          guide.pending.amountMinor -
          guide.available.amountMinor -
          (guide.reversed?.amountMinor ?? 0),
      ))
    : 0;
  return {
    currency,
    lifetime: native ? guide.lifetime.amountMinor : confirmed,
    pending,
    available,
    unpaid: pending + available,
    paid: baselinePaid + recordedPaid,
    reversed: native ? (guide.reversed?.amountMinor ?? 0) : 0,
    recordedPaid,
    nextPayoutDate: monthlyPayoutDate(),
    releasableToday: pending + available,
  };
}

export type BankTransferInput = Omit<
  BankTransfer,
  "id" | "createdAt" | "updatedAt"
>;

export function saveBankTransfer(
  state: PlatformState,
  input: BankTransferInput,
  transferId: string,
  expectedUpdatedAt?: string,
): PlatformState {
  if (
    !input ||
    typeof input !== "object" ||
    !input.amount ||
    ![
      input.guideId,
      input.bankName,
      input.accountLastFour,
      input.reference,
      input.note,
    ].every((value) => typeof value === "string") ||
    input.bankName.length > 80 ||
    input.reference.length > 120 ||
    input.note.length > 2000
  )
    throw new Error("Enter valid guide, bank and transfer details.");
  input = {
    ...input,
    bankName: input.bankName.trim(),
    reference: input.reference.trim(),
    note: input.note.trim(),
  };
  const guide = state.guides.find((g) => g.id === input.guideId);
  const existing = state.transfers.find((t) => t.id === transferId);
  if (expectedUpdatedAt && existing?.updatedAt !== expectedUpdatedAt)
    throw new Error("This transfer changed. Reload before editing it.");
  if (existing && !expectedUpdatedAt) {
    if (
      existing.guideId === input.guideId &&
      existing.amount.amountMinor === input.amount.amountMinor &&
      existing.amount.currency === input.amount.currency &&
      [
        "status",
        "paidAt",
        "bankName",
        "accountLastFour",
        "reference",
        "note",
      ].every(
        (key) =>
          existing[key as keyof BankTransfer] ===
          input[key as keyof BankTransferInput],
      )
    )
      return state;
    throw new Error(
      "This transfer request was already saved. Reload before making another transfer.",
    );
  }
  if (
    !guide ||
    (expectedUpdatedAt && !existing) ||
    (existing && existing.guideId !== guide.id)
  )
    throw new Error("Select a valid guide and transfer record.");
  if (
    !Number.isSafeInteger(input.amount.amountMinor) ||
    input.amount.amountMinor <= 0 ||
    !guideWalletCurrencies(guide, state.saleConfirmations).includes(
      input.amount.currency,
    )
  )
    throw new Error("Enter a positive amount in the guide’s wallet currency.");
  if (!["paid", "processing", "failed"].includes(input.status))
    throw new Error("Select a transfer status.");
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(input.paidAt) ||
    !Number.isFinite(Date.parse(input.paidAt)) ||
    new Date(input.paidAt).toISOString().slice(0, 10) !== input.paidAt
  )
    throw new Error("Enter a valid transfer date.");
  if (input.status === "paid" && input.paidAt > businessDate())
    throw new Error(
      "A future transfer cannot be marked paid before its transfer date.",
    );
  if (
    !input.bankName.trim() ||
    !/^[a-zA-Z0-9]{4}$/.test(input.accountLastFour) ||
    input.reference.trim().length < 3 ||
    input.note.trim().length < 8
  )
    throw new Error(
      "Add the bank, last four account characters, transfer reference and a note of at least 8 characters.",
    );
  if (
    state.transfers.some(
      (t) =>
        t.id !== transferId &&
        t.reference.toLowerCase() === input.reference.trim().toLowerCase(),
    )
  )
    throw new Error("A transfer with this reference already exists.");
  const payable = guideBalances(
    guide,
    state.transfers.filter((t) => t.id !== transferId),
    state.saleConfirmations,
    input.amount.currency,
  ).unpaid;
  if (input.status === "paid" && input.amount.amountMinor > payable)
    throw new Error(
      "Paid transfers cannot exceed this guide’s unpaid earnings in the selected currency.",
    );
  const now = new Date(
    Math.max(Date.now(), existing ? Date.parse(existing.updatedAt) + 1 : 0),
  ).toISOString();
  const transfer: BankTransfer = {
    ...input,
    id: transferId,
    bankName: input.bankName.trim(),
    reference: input.reference.trim(),
    note: input.note.trim(),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  const amount = new Intl.NumberFormat("en", {
    style: "currency",
    currency: input.amount.currency,
  }).format(input.amount.amountMinor / 100);
  return {
    ...state,
    transfers: existing
      ? state.transfers.map((t) => (t.id === transferId ? transfer : t))
      : [transfer, ...state.transfers],
    messages: [
      {
        id: crypto.randomUUID(),
        title: "Bank transfer update",
        kind: "transfer",
        link: "/guide/transfers",
        linkLabel: "View transfer history",
        recipients: [guide.id],
        date: now,
        body: `${amount} · ${transfer.status} · ${transfer.paidAt} · ${transfer.bankName} · account ending ${transfer.accountLastFour} · reference ${transfer.reference}. ${transfer.note}`,
      },
      ...state.messages,
    ],
    audit: [
      {
        id: crypto.randomUUID(),
        action: existing ? "bank transfer updated" : "bank transfer recorded",
        entity: transferId,
        date: now,
        reason: `${guide.id} · ${amount} · ${transfer.status} · ${transfer.reference}. ${transfer.note}`,
      },
      ...state.audit,
    ],
  };
}

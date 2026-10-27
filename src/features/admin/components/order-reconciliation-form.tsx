"use client";
import { useState, type FormEvent } from "react";
import { useAdmin } from "../admin-context";
import type {
  OrderReview,
  OrderReviewInput,
} from "@/features/platform/order-reviews";
import { businessDate } from "@/features/platform/payout-schedule";
import { normalizeGuideCode } from "@/features/referrals/codes";
import { formatMoney } from "@/lib/format";
import { BackendNotice, Field, Modal, StatusBadge } from "./primitives";
export function OrderReconciliationForm({
  orders,
  onDraft,
  onClose,
}: {
  orders: OrderReview[];
  onDraft: (order: OrderReviewInput) => Promise<void>;
  onClose: () => void;
}) {
  const { products, guides } = useAdmin();
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [code, setCode] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const normalized = normalizeGuideCode(code),
    guide = guides.find((g) => g.code === normalized),
    product = products.find((p) => p.id === productId);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    const val = (key: string) => String(data.get(key) ?? "").trim();
    const shop = val("shop"),
      order = val("order"),
      line = val("line"),
      amount = val("amount"),
      date = val("date"),
      evidence = val("evidence");
    if (
      !/^\d{1,30}$/.test(shop) ||
      !/^\d{1,30}$/.test(order) ||
      !/^\d{1,30}$/.test(line)
    ) {
      setError(
        "Shop, order and line IDs must be numeric strings of 1–30 digits.",
      );
      return;
    }
    if (!/^\d{1,6}(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) {
      setError("Enter a positive order amount with at most two decimals.");
      return;
    }
    if (!guide || guide.status !== "approved") {
      setError(
        "Use a registered code for an approved guide. Unknown, pending or suspended guides require investigation.",
      );
      return;
    }
    if (!product || product.status !== "active") {
      setError("Select an active product.");
      return;
    }
    if (orders.some((row) => row.shopId === shop && row.id === order)) {
      setError(
        "This shop/order already exists in the review queue. Review the existing record instead.",
      );
      return;
    }
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      date > businessDate() ||
      evidence.length < 10
    ) {
      setError(
        "Choose a valid past order date and describe the purchase evidence reference (at least 10 characters).",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onDraft({
        id: order,
        shopId: shop,
        lineId: line,
        productId,
        code: normalized!,
        amount: { amountMinor: Math.round(Number(amount) * 100), currency },
        date,
        evidence,
      });
      onClose();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not save the order review.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title="Record Etsy order for review"
      onClose={() => {
        if (!busy) onClose();
      }}
      wide
    >
      <BackendNotice>
        Save an order for manual review. This does not verify the purchase or
        create a commission. Reference authentic evidence held in protected
        storage; evidence file uploads are not connected.
      </BackendNotice>
      <form className="ad-form" onSubmit={submit}>
        {error && (
          <p role="alert" className="ad-form-error">
            {error}
          </p>
        )}
        <div className="ad-form-grid">
          <Field label="Etsy shop ID">
            <input
              required
              name="shop"
              inputMode="numeric"
              placeholder="123456789"
            />
          </Field>
          <Field label="Etsy order ID">
            <input
              required
              name="order"
              inputMode="numeric"
              placeholder="80125"
            />
          </Field>
          <Field
            label="Etsy order line item ID"
            hint="Required before any future commission credit."
          >
            <input
              required
              name="line"
              inputMode="numeric"
              placeholder="90125"
            />
          </Field>
          <Field label="Product">
            <select
              required
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
            >
              {products
                .filter((product) => product.status === "active")
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Applied promo code">
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Guide promo code"
            />
          </Field>
          <Field label="Matched guide">
            <input readOnly value={guide?.name ?? "No registered match"} />
          </Field>
          <Field label="Order total">
            <input
              required
              name="amount"
              inputMode="decimal"
              placeholder="12.00"
            />
          </Field>
          <Field label="Currency">
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              {["USD", "EUR", "MAD"].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Order date">
            <input required name="date" type="date" max={businessDate()} />
          </Field>
          <Field label="Verification status">
            <span>
              <StatusBadge status="awaiting_evidence" />
            </span>
          </Field>
        </div>
        <Field
          label="Purchase evidence reference"
          hint="Reference authentic purchase evidence without pasting sensitive customer information."
        >
          <textarea
            name="evidence"
            required
            minLength={10}
            maxLength={1000}
            rows={3}
            placeholder="Receipt or seller order export reference to review…"
          />
        </Field>
        <Field
          label="Authentic evidence upload"
          hint="Protected storage and server authorization required."
        >
          <input type="file" disabled />
        </Field>
        <div className="ad-policy-snapshot">
          <strong>
            Configured commission:{" "}
            {product ? formatMoney(product.commission) : "—"} per eligible line
          </strong>
          <p>
            No amount is credited by an order review. Record a sale separately
            after reviewing authentic purchase evidence.
          </p>
        </div>
        <div className="ad-dialog-actions">
          <button
            className="ad-button"
            type="button"
            onClick={onClose}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="ad-button ad-primary"
            disabled={busy}
          >
            {busy ? "Saving…" : "Save order review"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

"use client";
import { useState, type FormEvent } from "react";
import { useAdminDemo } from "../demo-context";
import type { DemoOrder } from "../types";
import { normalizeGuideCode } from "@/features/referrals/codes";
import { formatMoney } from "@/lib/format";
import { BackendNotice, Field, Modal, StatusBadge } from "./primitives";
export function OrderReconciliationForm({
  orders,
  onDraft,
  onClose,
}: {
  orders: DemoOrder[];
  onDraft: (order: DemoOrder) => void;
  onClose: () => void;
}) {
  const { products, guides } = useAdminDemo();
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [code, setCode] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [error, setError] = useState("");
  const normalized = normalizeGuideCode(code),
    guide = guides.find((g) => g.code === normalized),
    product = products.find((p) => p.id === productId);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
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
      setError("Enter a positive sample amount with at most two decimals.");
      return;
    }
    if (!guide || guide.status !== "approved") {
      setError(
        "Use a registered code for an approved demo guide. Unknown, pending or suspended guides require investigation.",
      );
      return;
    }
    if (!product || currency !== product.commission.currency) {
      setError(
        "Select a product and matching policy currency. No currency conversion is performed.",
      );
      return;
    }
    if (orders.some((row) => row.shopId === shop && row.id === order)) {
      setError(
        "This shop/order already exists in the local review queue. Review the existing record instead.",
      );
      return;
    }
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      date > "2026-10-10" ||
      evidence.length < 10
    ) {
      setError(
        "Choose a valid past order date and describe the sample evidence reference (at least 10 characters).",
      );
      return;
    }
    onDraft({
      id: order,
      shopId: shop,
      lineId: line,
      productId,
      code: normalized!,
      guideId: guide.id,
      amount: { amountMinor: Math.round(Number(amount) * 100), currency },
      date,
      status: "awaiting_evidence",
      commission: product.commission,
      evidence: `Unvalidated local note: ${evidence}`,
      reason:
        "Local draft only. Authentic Etsy evidence and authorized review required.",
    });
    onClose();
  }
  return (
    <Modal title="Prepare order reconciliation draft" onClose={onClose} wide>
      <BackendNotice>
        Sample data only. This form creates a local review draft, never a
        verified order or commission. Evidence uploads are disabled until
        protected server storage exists.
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
              {products.map((p) => (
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
              placeholder="GUIDE_ABDE"
            />
          </Field>
          <Field label="Matched guide (preview lookup)">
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
            <input required name="date" type="date" max="2026-10-10" />
          </Field>
          <Field label="Verification status">
            <span>
              <StatusBadge status="awaiting_evidence" />
            </span>
          </Field>
        </div>
        <Field
          label="Sample evidence review note"
          hint="Do not paste real customer information or private credentials."
        >
          <textarea
            name="evidence"
            required
            minLength={10}
            maxLength={2000}
            rows={3}
            placeholder="Example: order export to review for applied coupon…"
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
            Configured commission preview:{" "}
            {product ? formatMoney(product.commission) : "—"} per eligible line
          </strong>
          <p>
            No amount is credited. The future server must snapshot the versioned
            policy after evidence verification.
          </p>
        </div>
        <div className="ad-dialog-actions">
          <button className="ad-button" type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="ad-button ad-primary">
            Add local review draft
          </button>
        </div>
      </form>
    </Modal>
  );
}

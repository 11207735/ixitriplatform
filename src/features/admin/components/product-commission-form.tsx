"use client";
import { useState, type FormEvent } from "react";
import { flushSharedAdmin } from "@/features/platform/store";
import { useAdminDemo } from "../demo-context";
import type { AdminProduct } from "../types";
import { Field, Modal } from "./primitives";

export function ProductCommissionForm({
  product,
  onClose,
}: {
  product: AdminProduct;
  onClose: () => void;
}) {
  const { saveProduct, shared } = useAdminDemo();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = String(data.get("amount"));
    if (!/^\d{1,5}(\.\d{1,2})?$/.test(value) || Number(value) > 10000) {
      setError(
        "Enter a commission from 0 to 10,000, with up to two decimal places.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      saveProduct({
        ...product,
        commission: {
          amountMinor: Math.round(Number(value) * 100),
          currency: String(data.get("currency")),
        },
      });
      if (shared) await flushSharedAdmin();
      onClose();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Could not save this commission.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title="Set product commission"
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <form className="ad-form" onSubmit={submit}>
        <p>
          <strong>{product.title}</strong>
        </p>
        <Field label="Commission per sale">
          <input
            name="amount"
            inputMode="decimal"
            required
            defaultValue={(product.commission.amountMinor / 100).toFixed(2)}
            disabled={busy}
          />
        </Field>
        <Field label="Commission currency">
          <select
            name="currency"
            defaultValue={product.commission.currency}
            disabled={busy}
          >
            {["USD", "EUR", "MAD"].map((currency) => (
              <option key={currency}>{currency}</option>
            ))}
          </select>
        </Field>
        <p className="ad-muted">
          Applies to future confirmed sales. Existing confirmations keep their
          recorded commission.
        </p>
        {error && (
          <p role="alert" className="ad-form-error">
            {error}
          </p>
        )}
        <div className="ad-dialog-actions">
          <button
            className="ad-button"
            type="button"
            onClick={onClose}
            disabled={busy}
          >
            Cancel
          </button>
          <button className="ad-button ad-primary" disabled={busy}>
            {busy ? "Saving…" : "Save commission"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

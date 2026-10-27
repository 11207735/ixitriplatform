"use client";
import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Copy, Search } from "lucide-react";
import { useAdmin } from "../admin-context";
import {
  usePlatform,
  updatePlatform,
  flushSharedAdmin,
  refreshSharedAdmin,
} from "@/features/platform/store";
import {
  confirmGuideSale,
  editGuideSale,
  deleteGuideSale,
  type SaleConfirmation,
  type SaleHistoryInput,
} from "@/features/platform/sale-confirmations";
import { NumericValue } from "@/components/ui/numeric-value";
import { confirmationTotals } from "@/features/platform/guide-progress";
import { formatMoney } from "@/lib/format";
import { Modal, Panel, Field } from "../components/primitives";

export function ConfirmSalesView() {
  const state = usePlatform();
  const { shared } = useAdmin();
  const params = useSearchParams();
  const [code, setCode] = useState(params.get("code") ?? "");
  const [quantity, setQuantity] = useState("1");
  const products = state.products.filter(
    (product) => product.status === "active" && !product.sourceProductId,
  );
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const product = products.find((item) => item.id === productId);
  const [historyCode, setHistoryCode] = useState("all");
  const [historyLimit, setHistoryLimit] = useState(30);
  const [requestId, setRequestId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [dashboardLink, setDashboardLink] = useState("");
  const [historyAction, setHistoryAction] = useState<{
    mode: "edit" | "delete";
    sale: SaleConfirmation;
  } | null>(null);
  const search = code.trim().toUpperCase();
  const guide = state.guides.find((item) => item.code === search);
  const matches = search
    ? state.guides
        .filter(
          (item) =>
            item.code.includes(search) ||
            item.name.toUpperCase().includes(search),
        )
        .slice(0, 8)
    : [];
  const amountMinor = product?.commission.amountMinor ?? 0;
  const total = Number(quantity) * amountMinor;
  const currency = product?.commission.currency ?? "USD";
  const money = (amountMinor: number, code = currency) =>
    formatMoney({ amountMinor, currency: code });
  const records = (state.saleConfirmations ?? [])
    .filter((sale) =>
      guide
        ? sale.guideId === guide.id
        : historyCode === "all" || sale.guideId === historyCode,
    )
    .toSorted((a, b) => b.confirmedAt.localeCompare(a.confirmedAt));
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!guide || busy) return;
    const data = new FormData(event.currentTarget);
    const id = requestId ?? crypto.randomUUID();
    setRequestId(id);
    setBusy(true);
    setError("");
    setFeedback("");
    const input = {
      id,
      promoCode: guide.code,
      productId,
      quantity: Number(quantity),
      unitAmountMinor: amountMinor,
      reference: String(data.get("reference") ?? ""),
      note: String(data.get("note") ?? ""),
      evidenceReference: String(data.get("evidenceReference") ?? ""),
      purchaseEvidenceReviewed: data.get("purchaseEvidenceReviewed") === "on",
    };
    try {
      if (shared) {
        await flushSharedAdmin();
        const response = await fetch("/api/admin/sales", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        await refreshSharedAdmin();
      } else updatePlatform((current) => confirmGuideSale(current, input));
      setFeedback(
        `${quantity} ${quantity === "1" ? "sale" : "sales"} confirmed for ${guide.name.replace(/\s*· Demo$/, "")} · ${money(total)}. “Confirmation sells” was sent to this guide’s dashboard.`,
      );
      setRequestId(null);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not confirm the sale. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function changeHistory(
    mode: "edit" | "delete",
    input: SaleHistoryInput,
  ) {
    if (shared) {
      await flushSharedAdmin();
      const response = await fetch("/api/admin/sales", {
        method: mode === "edit" ? "PATCH" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(
          result.error || "Could not update the sale confirmation.",
        );
      await refreshSharedAdmin();
    } else
      updatePlatform((current) =>
        mode === "edit"
          ? editGuideSale(current, input)
          : deleteGuideSale(current, input),
      );
    setHistoryAction(null);
    setFeedback(
      mode === "edit"
        ? "Sale confirmation updated. Guide totals and the confirmation message are up to date."
        : "Sale confirmation deleted. Its sales and earnings were removed from guide totals.",
    );
  }
  async function copyDashboardLink() {
    if (!guide) return;
    setError("");
    try {
      const response = await fetch(
        `/api/admin/guides/${encodeURIComponent(guide.id)}/access`,
        { method: "POST" },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      const link = new URL(result.path, window.location.origin).toString();
      setDashboardLink(link);
      try {
        await navigator.clipboard.writeText(link);
        setFeedback(
          "Private guide dashboard link copied. Share it only with this guide.",
        );
      } catch {
        setFeedback(
          "Copy the private guide dashboard link below and share it only with this guide.",
        );
      }
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not create a dashboard link.",
      );
    }
  }
  return (
    <>
      <Panel
        title="Confirm sell"
        subtitle="Review authentic purchase evidence, select the guide and product, then record the sale. Etsy verification is manual."
      >
        <form onSubmit={submit} className="ad-form ad-form-padded">
          <Field
            label="Search by guide promo code"
            hint="Choose an exact code before confirming. Names can also help you find the guide."
          >
            <div className="ad-sale-search">
              <Search size={18} />
              <input
                aria-label="Search by guide promo code"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value);
                  setRequestId(null);
                  setDashboardLink("");
                  setFeedback("");
                }}
                placeholder="GUIDE_ABDE"
                autoComplete="off"
                disabled={busy}
              />
            </div>
          </Field>
          {!guide && matches.length > 0 && (
            <div
              className="ad-sale-matches"
              role="group"
              aria-label="Matching guides"
            >
              {matches.map((item) => (
                <button
                  type="button"
                  className="ad-button"
                  key={item.id}
                  onClick={() => setCode(item.code)}
                  disabled={busy}
                >
                  <strong>{item.code}</strong> · {item.name} · {item.status}
                </button>
              ))}
            </div>
          )}
          {search && !matches.length && !guide && (
            <p>No guide matches this promo code.</p>
          )}
          {guide && (
            <div className="ad-notice" data-testid="sale-guide-match">
              <strong>{guide.name}</strong>
              <span>
                {guide.code} · {guide.city} · {guide.status}
              </span>
              {guide.status !== "approved" && (
                <p>Only approved guides can receive sale confirmations.</p>
              )}
            </div>
          )}
          <Field
            label="Product"
            hint="The saved product commission is applied to each confirmed sale."
          >
            <select
              value={productId}
              onChange={(event) => {
                setProductId(event.target.value);
                setRequestId(null);
              }}
              disabled={busy}
              required
            >
              {products.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title} · {formatMoney(item.commission)} per sale
                </option>
              ))}
            </select>
          </Field>
          <div className="ad-form-grid">
            <Field label="Number of sales">
              <select
                value={quantity}
                onChange={(event) => {
                  setQuantity(event.target.value);
                  setRequestId(null);
                }}
                disabled={busy}
              >
                {Array.from({ length: 100 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label={`Commission per sale (${currency})`}
              hint="Change this amount in Products → Set commission."
            >
              <input value={(amountMinor / 100).toFixed(2)} readOnly />
            </Field>
          </div>
          <Field
            label="Order reference (optional)"
            hint="A reference helps prevent confirming the same order twice."
          >
            <input
              name="reference"
              maxLength={120}
              disabled={busy}
              onChange={() => setRequestId(null)}
            />
          </Field>
          <Field
            label="Purchase evidence reference"
            hint="Reference a seller receipt, order export, or other authentic purchase evidence. Keep sensitive evidence in protected storage."
          >
            <textarea
              name="evidenceReference"
              required
              minLength={10}
              maxLength={1000}
              rows={2}
              disabled={busy}
              onChange={() => setRequestId(null)}
            />
          </Field>
          <label className="ad-checkbox">
            <input
              type="checkbox"
              name="purchaseEvidenceReviewed"
              required
              disabled={busy}
              onChange={() => setRequestId(null)}
            />
            I reviewed authentic purchase evidence and authorize this
            commission.
          </label>
          <Field label="Sale note (optional)">
            <textarea
              name="note"
              rows={2}
              maxLength={1000}
              disabled={busy}
              onChange={() => setRequestId(null)}
            />
          </Field>
          <p className="ad-sale-summary">
            {quantity} × {money(amountMinor)} = <strong>{money(total)}</strong>{" "}
            {currency}
          </p>
          <button
            type="submit"
            className="ad-button ad-primary"
            disabled={
              busy || !guide || guide.status !== "approved" || amountMinor <= 0
            }
          >
            <Check size={17} />
            {busy ? "Confirming…" : "Confirm sell"}
          </button>
          {shared && guide?.status === "approved" && (
            <button
              type="button"
              className="ad-button"
              onClick={copyDashboardLink}
              disabled={busy}
            >
              <Copy size={16} />
              Copy guide dashboard link
            </button>
          )}
          {dashboardLink && (
            <Field label="Private guide dashboard link">
              <input
                readOnly
                value={dashboardLink}
                onFocus={(event) => event.target.select()}
              />
            </Field>
          )}
          {feedback && (
            <p role="status" className="ad-notice">
              {feedback}
            </p>
          )}
          {error && (
            <p role="alert" className="ad-form-error">
              {error}
            </p>
          )}
        </form>
      </Panel>
      <Panel
        title={
          guide
            ? `${guide.name} · sale confirmation history`
            : "Sale confirmation history"
        }
        actions={
          !guide && (
            <select
              aria-label="Filter confirmation history by guide"
              value={historyCode}
              onChange={(event) => {
                setHistoryCode(event.target.value);
                setHistoryLimit(30);
              }}
            >
              <option value="all">All guides</option>
              {state.guides.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.code}
                </option>
              ))}
            </select>
          )
        }
      >
        {!records.length && (
          <p className="ad-form-padded">No confirmed sales yet.</p>
        )}
        <div className="ad-sale-history">
          {records.slice(0, historyLimit).map((sale) => (
            <article key={sale.id} data-sale-id={sale.id}>
              <strong>
                {state.guides.find((item) => item.id === sale.guideId)?.name ??
                  sale.promoCode}
              </strong>
              <p>
                {sale.productTitle ? `${sale.productTitle} · ` : ""}
                {sale.promoCode} · {sale.quantity} ×{" "}
                {money(sale.unitAmountMinor, sale.currency)} ={" "}
                {money(sale.totalAmountMinor, sale.currency)}
              </p>
              <small>
                {new Date(sale.confirmedAt).toLocaleString("en", {
                  timeZone: "Africa/Casablanca",
                })}
                {sale.reference ? ` · ${sale.reference}` : ""}
              </small>
              {sale.note && <p>{sale.note}</p>}
              <div className="ad-inline-actions">
                <button
                  type="button"
                  className="ad-button"
                  aria-label={`Edit sale confirmation ${sale.reference || sale.id}`}
                  onClick={() => setHistoryAction({ mode: "edit", sale })}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="ad-button ad-danger-outline"
                  aria-label={`Delete sale confirmation ${sale.reference || sale.id}`}
                  onClick={() => setHistoryAction({ mode: "delete", sale })}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
        {records.length > historyLimit && (
          <div className="ad-form-padded">
            <button
              type="button"
              className="ad-button"
              onClick={() => setHistoryLimit((limit) => limit + 30)}
            >
              Show more confirmations
            </button>
          </div>
        )}
      </Panel>
      {historyAction && (
        <SaleHistoryDialog
          key={`${historyAction.mode}-${historyAction.sale.id}`}
          action={historyAction}
          onClose={() => setHistoryAction(null)}
          onSubmit={changeHistory}
        />
      )}
    </>
  );
}

export function SaleConfirmationTotals() {
  const state = usePlatform();
  const records = state.saleConfirmations ?? [];
  return (
    <div className="ad-sale-totals">
      <Panel title="Confirmed sales">
        <strong data-testid="admin-confirmed-sales">
          <NumericValue
            value={records.reduce((sum, sale) => sum + sale.quantity, 0)}
          />
        </strong>
        <p>Sales recorded across the platform</p>
      </Panel>
      <Panel title="Confirmed guide earnings">
        <strong data-testid="admin-confirmed-earnings">
          {confirmationTotals(records).length ? (
            confirmationTotals(records).map((total) => (
              <span key={total.currency}>
                <NumericValue value={formatMoney(total)} />{" "}
              </span>
            ))
          ) : (
            <NumericValue value="$0.00" />
          )}
        </strong>
        <p>Total recorded commissions · grouped by currency</p>
      </Panel>
    </div>
  );
}
function SaleHistoryDialog({
  action,
  onClose,
  onSubmit,
}: {
  action: { mode: "edit" | "delete"; sale: SaleConfirmation };
  onClose: () => void;
  onSubmit: (mode: "edit" | "delete", input: SaleHistoryInput) => Promise<void>;
}) {
  const { mode, sale } = action;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await onSubmit(mode, {
        id: sale.id,
        expectedUpdatedAt: sale.updatedAt ?? sale.confirmedAt,
        ...(mode === "edit"
          ? {
              quantity: Number(data.get("quantity")),
              unitAmountMinor: Math.round(Number(data.get("amount")) * 100),
              reference: String(data.get("reference") ?? ""),
              note: String(data.get("note") ?? ""),
            }
          : {}),
      });
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Could not update this confirmation.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={
        mode === "edit" ? "Edit sale confirmation" : "Delete sale confirmation"
      }
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <form className="ad-form" onSubmit={submit}>
        <p>
          <strong>{sale.promoCode}</strong>
          {sale.reference ? ` · ${sale.reference}` : ""}
        </p>
        {mode === "edit" ? (
          <>
            <div className="ad-form-grid">
              <Field label="Number of sales">
                <input
                  name="quantity"
                  type="number"
                  required
                  min="1"
                  max="1000"
                  step="1"
                  defaultValue={sale.quantity}
                  disabled={busy}
                />
              </Field>
              <Field label={`Amount per sale (${sale.currency})`}>
                <input
                  name="amount"
                  type="number"
                  required
                  min="0.01"
                  max="10000"
                  step="0.01"
                  defaultValue={(sale.unitAmountMinor / 100).toFixed(2)}
                  disabled={busy}
                />
              </Field>
            </div>
            <Field label="Order reference (optional)">
              <input
                name="reference"
                maxLength={120}
                defaultValue={sale.reference}
                disabled={busy}
              />
            </Field>
            <Field label="Sale note (optional)">
              <textarea
                name="note"
                maxLength={1000}
                rows={3}
                defaultValue={sale.note}
                disabled={busy}
              />
            </Field>
            <p className="ad-muted">
              Saving updates the guide’s sales count, pending earnings and
              existing confirmation message.
            </p>
          </>
        ) : (
          <p>
            Delete this confirmation of {sale.quantity}{" "}
            {sale.quantity === 1 ? "sale" : "sales"} and{" "}
            {formatMoney({
              amountMinor: sale.totalAmountMinor,
              currency: sale.currency,
            })}
            ? Its sales and earnings will be removed from guide totals, along
            with its confirmation message.
          </p>
        )}
        {error && (
          <p className="ad-form-error" role="alert">
            {error}
          </p>
        )}
        <div className="ad-dialog-actions">
          <button
            type="button"
            className="ad-button"
            onClick={onClose}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            type="submit"
            className={`ad-button ${mode === "delete" ? "ad-danger" : "ad-primary"}`}
            disabled={busy}
          >
            {busy
              ? "Saving…"
              : mode === "edit"
                ? "Save changes"
                : "Delete confirmation"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

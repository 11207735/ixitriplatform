"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useAdmin } from "../admin-context";
import {
  usePlatform,
  updatePlatform,
  flushSharedAdmin,
  refreshSharedAdmin,
} from "@/features/platform/store";
import {
  createOrderReview,
  reviewOrder,
  type OrderReview,
  type OrderReviewInput,
  type OrderReviewDecision,
} from "@/features/platform/order-reviews";
import { formatMoney } from "@/lib/format";
import {
  SectionIntro,
  BackendNotice,
  Panel,
  StatusBadge,
  Modal,
  Field,
} from "../components/primitives";
import { DataTable } from "../components/data-table";
import { OrderReconciliationForm } from "../components/order-reconciliation-form";
import { ConfirmedSaleOrders } from "../components/confirmed-sale-orders";
export function OrdersView() {
  const state = usePlatform();
  const { shared, notify } = useAdmin();
  const [adding, setAdding] = useState(false);
  const [reviewing, setReviewing] = useState<OrderReview | null>(null);
  const orders = state.orderReviews ?? [];
  async function save(
    input: OrderReviewInput | OrderReviewDecision,
    decision = false,
  ) {
    if (shared) {
      await flushSharedAdmin();
      const response = await fetch("/api/admin/orders", {
        method: decision ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "Could not save order review.");
      await refreshSharedAdmin();
    } else
      updatePlatform((current) =>
        decision
          ? reviewOrder(current, input as OrderReviewDecision)
          : createOrderReview(current, input as OrderReviewInput),
      );
    notify(
      shared
        ? "Order review saved on the server."
        : "Order review saved in this browser.",
    );
  }
  return (
    <>
      <SectionIntro
        title="Etsy orders"
        description="Review persisted Etsy orders and administrator-confirmed sales."
        actions={
          <>
            <button
              className="ad-button ad-primary"
              onClick={() => setAdding(true)}
            >
              Record Etsy order
            </button>
            <Link className="ad-button" href="/admin/confirm-sales">
              Confirm a sale
            </Link>
          </>
        }
      />
      <BackendNotice>
        Etsy order imports and automatic verification are not connected. Admin
        confirmations reflect recorded sales; they do not imply Etsy
        verification.
      </BackendNotice>
      <Panel
        title="Etsy order reviews"
        subtitle="Manual evidence review · no automatic commissions"
      >
        <DataTable
          label="Etsy order reviews"
          emptyTitle="No Etsy orders recorded yet"
          emptyDescription="Record an order with an authentic purchase evidence reference to begin manual review."
          rows={orders.map((order) => ({
            ...order,
            id: `${order.shopId}/${order.id}`,
            orderId: order.id,
          }))}
          columns={[
            {
              key: "order",
              label: "Shop / order",
              render: (order) => order.id,
            },
            {
              key: "guide",
              label: "Guide / promo code",
              render: (order) => order.code,
            },
            {
              key: "product",
              label: "Product",
              render: (order) =>
                state.products.find((product) => product.id === order.productId)
                  ?.title ?? order.productId,
            },
            {
              key: "amount",
              label: "Recorded order total",
              render: (order) => formatMoney(order.amount),
            },
            {
              key: "date",
              label: "Purchase date",
              render: (order) => order.date,
            },
            {
              key: "status",
              label: "Status",
              render: (order) => <StatusBadge status={order.status} />,
            },
            {
              key: "review",
              label: "Review",
              render: (order) => (
                <button
                  className="ad-button ad-small-button"
                  onClick={() => setReviewing({ ...order, id: order.orderId })}
                >
                  Review evidence
                </button>
              ),
            },
          ]}
        />
      </Panel>
      <ConfirmedSaleOrders />
      {adding && (
        <OrderReconciliationForm
          orders={orders}
          onDraft={save}
          onClose={() => setAdding(false)}
        />
      )}
      {reviewing && (
        <ReviewDialog
          order={reviewing}
          onClose={() => setReviewing(null)}
          onSave={async (input) => {
            await save(input, true);
            setReviewing(null);
          }}
        />
      )}
    </>
  );
}

function ReviewDialog({
  order,
  onClose,
  onSave,
}: {
  order: OrderReview;
  onClose: () => void;
  onSave: (input: OrderReviewDecision) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await onSave({
        shopId: order.shopId,
        id: order.id,
        expectedUpdatedAt: order.updatedAt,
        status: String(data.get("status")) as OrderReviewDecision["status"],
        reason: String(data.get("reason") ?? ""),
        purchaseEvidenceReviewed: data.get("evidenceReviewed") === "on",
      });
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not save review.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={`Review Etsy order ${order.id}`}
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <form className="ad-form" onSubmit={submit}>
        <p>
          <strong>Purchase evidence reference</strong>
          <br />
          {order.evidence}
        </p>
        <p>{order.reason}</p>
        <Field label="Review status">
          <select name="status" defaultValue="under_review" disabled={busy}>
            <option value="under_review">Under review</option>
            <option value="verified">Manually verified</option>
            <option value="rejected">Rejected</option>
          </select>
        </Field>
        <Field label="Review decision">
          <textarea
            name="reason"
            required
            minLength={10}
            maxLength={1000}
            rows={3}
            disabled={busy}
          />
        </Field>
        <label className="ad-checkbox">
          <input name="evidenceReviewed" type="checkbox" disabled={busy} />I
          reviewed authentic purchase evidence for this Etsy order.
        </label>
        <p className="ad-muted">
          Manual verification does not create a commission. Automatic Etsy
          verification and evidence uploads are not connected.
        </p>
        {error && (
          <p role="alert" className="ad-form-error">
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
          <button className="ad-button ad-primary" disabled={busy}>
            {busy ? "Saving…" : "Save review"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

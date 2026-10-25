"use client";
import { useState } from "react";
import { Plus, Eye, ShieldCheck } from "lucide-react";
import { useAdminDemo } from "../demo-context";
import { demoOrders } from "../fixtures";
import type { DemoOrder } from "../types";
import { DataTable } from "../components/data-table";
import { OrderReconciliationForm } from "../components/order-reconciliation-form";
import {
  BackendNotice,
  SectionIntro,
  Panel,
  SearchToolbar,
  StatusBadge,
  Modal,
  DetailGrid,
  Field,
} from "../components/primitives";
import { formatMoney } from "@/lib/format";
import { ConfirmedSaleOrders } from "../components/confirmed-sale-orders";
export function OrdersView() {
  const { guides, products, notify, log } = useAdminDemo();
  const [orders, setOrders] = useState(demoOrders);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState(false);
  const [selected, setSelected] = useState<DemoOrder | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  function saveNote() {
    if (note.trim().length < 8) {
      setError("Write a review reason of at least 8 characters.");
      return;
    }
    setOrders((rows) =>
      rows.map((row) =>
        row.id === selected!.id && row.shopId === selected!.shopId
          ? { ...row, reason: note.trim() }
          : row,
      ),
    );
    log("order review note", selected!.id, note.trim());
    notify(
      "Review note updated in this page only. Order verification and commissions are unchanged.",
    );
    setSelected(null);
  }
  return (
    <>
      <ConfirmedSaleOrders />
      <SectionIntro
        title="Evidence before attribution"
        description="A safe review workspace for guide-coded Etsy orders."
        actions={
          <button
            className="ad-button ad-primary"
            onClick={() => setForm(true)}
          >
            <Plus size={17} /> New review draft
          </button>
        }
      />
      <BackendNotice>
        All records and verified states are synthetic examples. Typed IDs and
        promo codes alone do not prove an Etsy purchase.
      </BackendNotice>
      <div className="ad-review-summary">
        <div>
          <ShieldCheck size={22} />
          <span>Authentic order evidence</span>
        </div>
        <span>→</span>
        <div>Permanent guide code match</div>
        <span>→</span>
        <div>Authorized approval</div>
        <span>→</span>
        <div>Pending commission</div>
      </div>
      <Panel>
        <SearchToolbar
          value={query}
          onChange={setQuery}
          placeholder="Search order, shop or promo code"
        >
          <select
            aria-label="Filter order verification"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            {[
              "all",
              "awaiting_evidence",
              "under_review",
              "verified",
              "rejected",
            ].map((s) => (
              <option key={s} value={s}>
                {s === "all" ? "All statuses" : s.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </SearchToolbar>
        <DataTable
          label="Etsy reconciliation queue"
          rows={orders.filter(
            (o) =>
              `${o.id} ${o.shopId} ${o.code}`
                .toLowerCase()
                .includes(query.toLowerCase()) &&
              (filter === "all" || o.status === filter),
          )}
          columns={[
            {
              key: "order",
              label: "Order / shop",
              render: (o) => (
                <span className="ad-mono">
                  {o.id}
                  <small className="ad-cell-sub">{o.shopId}</small>
                </span>
              ),
            },
            {
              key: "product",
              label: "Product",
              render: (o) => (
                <span>
                  {products.find((p) => p.id === o.productId)?.title ??
                    o.productId}
                  <small className="ad-cell-sub">Line: {o.lineId}</small>
                </span>
              ),
            },
            {
              key: "guide",
              label: "Guide / code",
              render: (o) => (
                <span>
                  {guides.find((g) => g.id === o.guideId)?.name ?? "Unmatched"}
                  <small className="ad-cell-sub ad-mono">{o.code}</small>
                </span>
              ),
            },
            {
              key: "amount",
              label: "Total",
              render: (o) => formatMoney(o.amount),
            },
            { key: "date", label: "Date", render: (o) => o.date },
            {
              key: "status",
              label: "Verification",
              render: (o) => <StatusBadge status={o.status} />,
            },
            {
              key: "review",
              label: "Review",
              render: (o) => (
                <button
                  className="ad-icon-button"
                  aria-label={`Review order ${o.id}`}
                  onClick={() => {
                    setSelected(o);
                    setNote(o.reason);
                    setError("");
                  }}
                >
                  <Eye size={17} />
                </button>
              ),
            },
          ]}
        />
      </Panel>
      <div className="ad-notice">
        Future imports enforce uniqueness per Etsy shop/order, one guide per
        order, and idempotent commission creation per shop/order/line. Reversals
        preserve historical ledger amounts.
      </div>
      {form && (
        <OrderReconciliationForm
          orders={orders}
          onClose={() => setForm(false)}
          onDraft={(order) => {
            setOrders((rows) => [order, ...rows]);
            notify(
              "Local review draft added. No order evidence was verified and no commission was created.",
            );
            log(
              "order draft",
              order.id,
              "Awaiting authentic evidence; browser-only preview.",
            );
          }}
        />
      )}
      {selected && (
        <Modal
          title={`Review ${selected.id}`}
          onClose={() => setSelected(null)}
          wide
        >
          <DetailGrid
            items={[
              ["Etsy shop ID", selected.shopId],
              ["Order ID", selected.id],
              ["Line item", selected.lineId],
              ["Order date", selected.date],
              [
                "Product",
                products.find((p) => p.id === selected.productId)?.title ??
                  selected.productId,
              ],
              ["Applied code", selected.code],
              [
                "Matched guide",
                guides.find((g) => g.id === selected.guideId)?.name ??
                  "Unmatched",
              ],
              ["Order total", formatMoney(selected.amount)],
              [
                "Verification",
                <StatusBadge key="status" status={selected.status} />,
              ],
              ["Commission policy preview", formatMoney(selected.commission)],
              ["Evidence / provenance", selected.evidence],
            ]}
          />
          <ol className="ad-workflow">
            <li>Authenticate Etsy evidence and shop ownership.</li>
            <li>
              Validate line, coupon, currency and original guide ownership.
            </li>
            <li>
              Lock unique shop/order attribution and snapshot commission policy.
            </li>
            <li>
              Approve pending ledger entry on the server; settle after refund
              review.
            </li>
          </ol>
          <BackendNotice>
            Approval, rejection and commission creation require an authenticated
            administrator backend. This review never changes balances.
          </BackendNotice>
          {error && (
            <p className="ad-form-error" role="alert">
              {error}
            </p>
          )}
          <Field label="History / review reason (demo)">
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              maxLength={2000}
            />
          </Field>
          <div className="ad-dialog-actions">
            <button className="ad-button" onClick={() => setSelected(null)}>
              Cancel
            </button>
            <button className="ad-button ad-primary" onClick={saveNote}>
              Save demo review note
            </button>
            <button className="ad-button" disabled>
              Approve attribution · backend required
            </button>
            <button className="ad-button ad-danger-outline" disabled>
              Reject submission · backend required
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

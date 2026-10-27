"use client";

import {
  businessDate,
  monthlyPayoutDate,
} from "@/features/platform/payout-schedule";
import { useState, type FormEvent } from "react";
import { Plus, Pencil, Landmark } from "lucide-react";
import {
  usePlatform,
  updatePlatform,
  flushSharedAdmin,
  refreshSharedAdmin,
} from "@/features/platform/store";
import { useAdmin } from "../admin-context";
import { GuideProgress } from "../components/guide-progress";
import { NumericValue } from "@/components/ui/numeric-value";
import {
  guideBalances,
  saveBankTransfer,
  defaultTransferReference,
  guideWalletCurrencies,
  type BankTransfer,
} from "@/features/platform/transfers";
import { formatMoney } from "@/lib/format";
import {
  SectionIntro,
  Panel,
  Modal,
  Field,
  StatusBadge,
} from "../components/primitives";
import { DataTable } from "../components/data-table";
import styles from "./bank-transfers.module.css";

export function BankTransfersView({
  initialGuideId,
  initialMonth,
  startOpen = false,
}: {
  initialGuideId?: string;
  initialMonth?: string;
  startOpen?: boolean;
} = {}) {
  const state = usePlatform();
  const { shared } = useAdmin();
  const [editing, setEditing] = useState<BankTransfer | "new" | null>(
    startOpen ? "new" : null,
  );
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [currency, setCurrency] = useState("");
  const [month, setMonth] = useState(
    initialMonth ?? businessDate().slice(0, 7),
  );
  const [guideId, setGuideId] = useState(
    initialGuideId ?? state.guides[0]?.id ?? "",
  );
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const guide = state.guides.find((g) => g.id === guideId) ?? state.guides[0];
  const walletCurrency = currency || guide?.lifetime.currency || "USD";
  const money = (amountMinor: number) =>
    formatMoney({ amountMinor, currency: walletCurrency });
  const current = editing && editing !== "new" ? editing : null;
  function open(record: BankTransfer | "new") {
    setEditing(record);
    setGuideId(
      record === "new"
        ? (initialGuideId ?? state.guides[0]?.id ?? "")
        : record.guideId,
    );
    setCurrency(record === "new" ? "" : record.amount.currency);
    setRequestId(crypto.randomUUID());
    setError("");
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !guide) return;
    const data = new FormData(event.currentTarget);
    const value = String(data.get("amount") ?? "");
    if (!/^\d{1,8}(\.\d{1,2})?$/.test(value)) {
      setError("Enter a valid amount with no more than two decimal places.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const input = {
        guideId: guide.id,
        amount: {
          amountMinor: Math.round(Number(value) * 100),
          currency: walletCurrency,
        },
        status: String(data.get("status")) as BankTransfer["status"],
        paidAt: String(data.get("date")),
        bankName: String(data.get("bank")),
        accountLastFour: String(data.get("lastFour")),
        reference: String(data.get("reference")),
        note: String(data.get("note")),
      };
      const id = current?.id ?? requestId;
      if (shared) {
        await flushSharedAdmin();
        const response = await fetch("/api/admin/transfers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id,
            input,
            expectedUpdatedAt: current?.updatedAt,
          }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        await refreshSharedAdmin();
      } else
        updatePlatform((snapshot) =>
          saveBankTransfer(snapshot, input, id, current?.updatedAt),
        );
      setEditing(null);
      setMessage(
        "Transfer record saved. The guide’s wallet, transfer history and notification are up to date.",
      );
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Unable to save the transfer record.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <SectionIntro
        title="Bank transfers"
        description="Review monthly earnings and record each guide’s bank transfer."
      />
      <div className="ad-notice">
        <Landmark size={20} />
        <p>
          Record completed or scheduled monthly transfers here. This form saves
          the payment record and informs the guide; it does not send money.
          Future transfers remain processing until paid.
        </p>
      </div>
      <Panel
        title="Transfer history"
        actions={
          <button className="ad-button ad-primary" onClick={() => open("new")}>
            <Plus size={17} /> Record transfer
          </button>
        }
      >
        <div className="ad-toolbar">
          <label className={styles.filter}>
            Guide{" "}
            <select
              aria-label="Filter transfers by guide"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="all">All guides</option>
              {state.guides.map((g) => (
                <option value={g.id} key={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <DataTable
          preview={false}
          label="Recorded bank transfers"
          emptyTitle="No transfers yet"
          emptyDescription="Recorded transfers will appear here."
          rows={state.transfers.filter(
            (t) => filter === "all" || t.guideId === filter,
          )}
          columns={[
            {
              key: "guide",
              label: "Guide",
              render: (t) =>
                state.guides.find((g) => g.id === t.guideId)?.name ?? t.guideId,
            },
            {
              key: "amount",
              label: "Amount",
              render: (t) => <NumericValue value={formatMoney(t.amount)} />,
            },
            { key: "date", label: "Transfer date", render: (t) => t.paidAt },
            {
              key: "bank",
              label: "Bank / destination",
              render: (t) => `${t.bankName} · •••• ${t.accountLastFour}`,
            },
            {
              key: "reference",
              label: "Reference",
              render: (t) => t.reference,
            },
            {
              key: "status",
              label: "Status",
              render: (t) => <StatusBadge status={t.status} />,
            },
            { key: "note", label: "Message to guide", render: (t) => t.note },
            {
              key: "edit",
              label: "Edit",
              render: (t) => (
                <button
                  className="ad-icon-button"
                  aria-label={`Edit transfer ${t.reference}`}
                  onClick={() => open(t)}
                >
                  <Pencil size={17} />
                </button>
              ),
            },
          ]}
        />
      </Panel>
      {message && (
        <p role="status" className="ad-notice">
          {message}
        </p>
      )}
      {editing && guide && (
        <Modal
          title={current ? "Update bank transfer" : "Record bank transfer"}
          onClose={() => {
            if (!busy) setEditing(null);
          }}
        >
          <form className="ad-form" onSubmit={submit}>
            <fieldset className="ad-transfer-fields" disabled={busy}>
              {error && (
                <p className="ad-form-error" role="alert">
                  {error}
                </p>
              )}
              <Field label="Guide">
                <select
                  value={guideId}
                  disabled={!!current || busy}
                  onChange={(e) => {
                    setGuideId(e.target.value);
                    setCurrency("");
                    setRequestId(crypto.randomUUID());
                  }}
                >
                  {state.guides.map((g) => (
                    <option value={g.id} key={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Wallet currency">
                <select
                  value={walletCurrency}
                  disabled={!!current || busy}
                  onChange={(event) => setCurrency(event.target.value)}
                >
                  {guideWalletCurrencies(guide, state.saleConfirmations).map(
                    (code) => (
                      <option key={code}>{code}</option>
                    ),
                  )}
                </select>
              </Field>
              <Field label="Progress month">
                <input
                  type="month"
                  value={month}
                  onChange={(event) => {
                    if (event.target.value) setMonth(event.target.value);
                  }}
                />
              </Field>
              <GuideProgress
                sales={state.saleConfirmations ?? []}
                guideId={guide.id}
                month={month}
              />
              <p className="ad-muted">
                Current unpaid earnings before this record:{" "}
                {money(
                  guideBalances(
                    guide,
                    state.transfers.filter((t) => t.id !== current?.id),
                    state.saleConfirmations,
                    walletCurrency,
                  ).unpaid,
                )}
              </p>
              <div className="ad-form-grid">
                <Field label={`Transfer amount (${walletCurrency})`}>
                  <input
                    name="amount"
                    required
                    inputMode="decimal"
                    defaultValue={
                      current
                        ? (current.amount.amountMinor / 100).toFixed(2)
                        : ""
                    }
                  />
                </Field>
                <Field label="Transfer date">
                  <input
                    type="date"
                    name="date"
                    required
                    defaultValue={current?.paidAt ?? monthlyPayoutDate()}
                  />
                </Field>
                <Field label="Bank name">
                  <input
                    name="bank"
                    required
                    maxLength={80}
                    defaultValue={current?.bankName ?? ""}
                  />
                </Field>
                <Field label="Last four account characters">
                  <input
                    name="lastFour"
                    required
                    pattern="[A-Za-z0-9]{4}"
                    maxLength={4}
                    defaultValue={current?.accountLastFour ?? ""}
                  />
                </Field>
                <Field label="Transfer reference">
                  <input
                    key={`${guide.id}-${current?.id ?? "new"}`}
                    name="reference"
                    required
                    minLength={3}
                    maxLength={120}
                    defaultValue={
                      current?.reference ??
                      defaultTransferReference(guide, state.transfers)
                    }
                  />
                </Field>
                <Field label="Transfer status">
                  <select
                    name="status"
                    defaultValue={current?.status ?? "processing"}
                  >
                    <option value="processing">Processing</option>
                    <option value="paid">Paid</option>
                    <option value="failed">Failed</option>
                  </select>
                </Field>
              </div>
              <Field label="Message to guide">
                <textarea
                  name="note"
                  required
                  minLength={8}
                  maxLength={2000}
                  rows={3}
                  defaultValue={current?.note ?? ""}
                  placeholder="Explain the payment or status update to the guide."
                />
              </Field>
              <div className="ad-dialog-actions">
                <button
                  type="button"
                  className="ad-button"
                  disabled={busy}
                  onClick={() => setEditing(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="ad-button ad-primary"
                  disabled={busy}
                >
                  {busy ? "Saving…" : "Save transfer record"}
                </button>
              </div>
            </fieldset>
          </form>
        </Modal>
      )}
    </>
  );
}

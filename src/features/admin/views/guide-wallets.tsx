"use client";
import { useState } from "react";
import Link from "next/link";
import { usePlatform } from "@/features/platform/store";
import {
  guideBalances,
  guideWalletCurrencies,
} from "@/features/platform/transfers";
import { businessDate } from "@/features/platform/payout-schedule";
import {
  confirmationTotals,
  guideProgress,
} from "@/features/platform/guide-progress";
import { NumericValue } from "@/components/ui/numeric-value";
import { formatMoney } from "@/lib/format";
import {
  SectionIntro,
  Panel,
  Modal,
  StatusBadge,
} from "../components/primitives";
import { DataTable } from "../components/data-table";
import { GuideProgress } from "../components/guide-progress";
import { BankTransfersView } from "./bank-transfers";

export function GuideWalletsView() {
  const state = usePlatform();
  const sales = state.saleConfirmations ?? [];
  const [month, setMonth] = useState(businessDate().slice(0, 7));
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [transferGuideId, setTransferGuideId] = useState<string | null>(null);
  const [transferVersion, setTransferVersion] = useState(0);
  const guides = state.guides.filter((guide) =>
    `${guide.name} ${guide.code}`.toLowerCase().includes(query.toLowerCase()),
  );
  const detail = state.guides.find((guide) => guide.id === selected);
  const wallets = (guide: (typeof state.guides)[number]) =>
    guideWalletCurrencies(guide, sales).map((currency) =>
      guideBalances(guide, state.transfers, sales, currency),
    );
  return (
    <>
      <SectionIntro
        title="Guide wallets & monthly progress"
        description="Track each guide’s confirmed sales by week, review their monthly earnings and record their payout."
      />
      <div className="ad-wallet-summary">
        {[
          ...new Set(
            state.guides.flatMap((guide) =>
              guideWalletCurrencies(guide, sales),
            ),
          ),
        ].flatMap((currency) => {
          const matching = state.guides.map((guide) =>
            guideBalances(guide, state.transfers, sales, currency),
          );
          return (["unpaid", "paid", "pending", "available"] as const).map(
            (key) => (
              <div className="ad-panel" key={`${currency}-${key}`}>
                <p>
                  {
                    {
                      unpaid: "Current unpaid earnings",
                      paid: "Transferred to date",
                      pending: "Pending review",
                      available: "Available",
                    }[key]
                  }{" "}
                  · {currency}
                </p>
                <strong>
                  <NumericValue
                    value={formatMoney({
                      amountMinor: matching.reduce(
                        (sum, wallet) => sum + wallet[key],
                        0,
                      ),
                      currency,
                    })}
                  />
                </strong>
              </div>
            ),
          );
        })}
      </div>
      <Panel
        title="Guide progress"
        actions={
          <label>
            Month{" "}
            <input
              aria-label="Progress month"
              type="month"
              value={month}
              onChange={(event) => {
                if (event.target.value) setMonth(event.target.value);
              }}
            />
          </label>
        }
      >
        <div className="ad-toolbar">
          <input
            aria-label="Search guide wallets"
            placeholder="Guide name or promo code"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <DataTable
          preview={false}
          label="Guide wallet snapshots"
          emptyTitle="No guide wallets yet"
          emptyDescription="Wallets appear after guides register."
          rows={guides}
          columns={[
            {
              key: "guide",
              label: "Guide",
              render: (guide) => (
                <span>
                  <strong>{guide.name}</strong>
                  <small className="ad-cell-sub">
                    {guide.code} · {guide.status}
                  </small>
                </span>
              ),
            },
            {
              key: "sales",
              label: "Confirmed sales this month",
              render: (guide) => (
                <NumericValue
                  value={guideProgress(sales, guide.id, month).sales}
                />
              ),
            },
            {
              key: "earned",
              label: "Monthly earnings",
              render: (guide) =>
                confirmationTotals(
                  guideProgress(sales, guide.id, month).records,
                ).map((amount) => (
                  <div key={amount.currency}>
                    <NumericValue value={formatMoney(amount)} />
                  </div>
                )),
            },
            {
              key: "weekly",
              label: "Weekly earnings",
              render: (guide) =>
                guideProgress(sales, guide.id, month).weeks.map((week) => (
                  <small className="ad-cell-sub" key={week.start}>
                    {week.start.slice(5)} – {week.end.slice(5)}: {week.sales}{" "}
                    sales ·{" "}
                    {week.earnings
                      .map((amount) => formatMoney(amount))
                      .join(" · ") || "—"}
                  </small>
                )),
            },
            {
              key: "unpaid",
              label: "Current unpaid earnings",
              render: (guide) =>
                wallets(guide).map((wallet) => (
                  <div key={wallet.currency}>
                    <NumericValue
                      value={formatMoney({
                        amountMinor: wallet.unpaid,
                        currency: wallet.currency,
                      })}
                    />
                  </div>
                )),
            },
            {
              key: "paid",
              label: "Transferred to date",
              render: (guide) =>
                wallets(guide).map((wallet) => (
                  <div key={wallet.currency}>
                    <NumericValue
                      value={formatMoney({
                        amountMinor: wallet.paid,
                        currency: wallet.currency,
                      })}
                    />
                  </div>
                )),
            },
            {
              key: "actions",
              label: "Progress & payment",
              render: (guide) => (
                <div className="ad-inline-actions">
                  <button
                    className="ad-button ad-small-button"
                    aria-label={`View wallet ${guide.id}`}
                    onClick={() => setSelected(guide.id)}
                  >
                    Weekly progress & history
                  </button>
                  <button
                    className="ad-button ad-small-button"
                    onClick={() => {
                      setTransferGuideId(guide.id);
                      setTransferVersion((version) => version + 1);
                    }}
                  >
                    Record transfer
                    <span className="sr-only"> for {guide.name}</span>
                  </button>
                  <Link
                    className="ad-button ad-small-button"
                    href={`/admin/confirm-sales?code=${encodeURIComponent(guide.code)}`}
                  >
                    Confirm sell
                  </Link>
                </div>
              ),
            },
          ]}
        />
      </Panel>
      <BankTransfersView
        key={`${transferGuideId ?? "all"}-${transferVersion}`}
        initialGuideId={transferGuideId ?? undefined}
        initialMonth={month}
        startOpen={!!transferGuideId}
      />
      {detail && (
        <Modal
          title={`${detail.name} wallet`}
          onClose={() => setSelected(null)}
          wide
        >
          <GuideProgress sales={sales} guideId={detail.id} month={month} />
          <h3>Confirmed sale history</h3>
          <DataTable
            preview={false}
            label="Guide confirmed sales"
            rows={sales
              .filter((sale) => sale.guideId === detail.id)
              .toSorted((a, b) => b.confirmedAt.localeCompare(a.confirmedAt))}
            columns={[
              {
                key: "date",
                label: "Date",
                render: (sale) => businessDate(new Date(sale.confirmedAt)),
              },
              {
                key: "product",
                label: "Product / reference",
                render: (sale) =>
                  `${sale.productTitle ?? "Manual sale"} · ${sale.reference || sale.id}`,
              },
              {
                key: "quantity",
                label: "Sales",
                render: (sale) => sale.quantity,
              },
              {
                key: "earnings",
                label: "Commission",
                render: (sale) =>
                  formatMoney({
                    amountMinor: sale.totalAmountMinor,
                    currency: sale.currency,
                  }),
              },
            ]}
          />
          <h3>Transfer history</h3>
          <DataTable
            preview={false}
            label="Guide wallet transfers"
            rows={state.transfers.filter(
              (transfer) => transfer.guideId === detail.id,
            )}
            columns={[
              {
                key: "date",
                label: "Date",
                render: (transfer) => transfer.paidAt,
              },
              {
                key: "reference",
                label: "Reference",
                render: (transfer) => transfer.reference,
              },
              {
                key: "amount",
                label: "Amount",
                render: (transfer) => formatMoney(transfer.amount),
              },
              {
                key: "status",
                label: "Status",
                render: (transfer) => <StatusBadge status={transfer.status} />,
              },
            ]}
          />
        </Modal>
      )}
    </>
  );
}

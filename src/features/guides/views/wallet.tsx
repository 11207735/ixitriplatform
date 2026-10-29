"use client";
import { useState } from "react";
import Link from "next/link";
import { usePlatform } from "@/features/platform/store";
import {
  guideBalances,
  guideWalletCurrencies,
} from "@/features/platform/transfers";
import {
  businessDate,
  monthlyPayoutDate,
} from "@/features/platform/payout-schedule";
import { guideProgress } from "@/features/platform/guide-progress";
import { formatMoney } from "@/lib/format";
import { NumericValue } from "@/components/ui/numeric-value";
import { SaleDetails } from "../components/sale-details";

export function GuideWallet() {
  const state = usePlatform();
  const guide =
    state.guides.find((item) => item.id === state.selectedGuide) ??
    state.guides[0];
  const [month, setMonth] = useState(businessDate().slice(0, 7));
  const sales = (state.saleConfirmations ?? []).filter(
    (sale) => sale.guideId === guide.id,
  );
  const progress = guideProgress(sales, guide.id, month);
  return (
    <section className="gd-subpage">
      <h1>Wallet & payouts</h1>
      <p>
        Earnings are tracked weekly and paid monthly. Next monthly payout
        review: {monthlyPayoutDate()}.
      </p>
      {guideWalletCurrencies(guide, sales).map((currency) => {
        const balances = guideBalances(guide, state.transfers, sales, currency);
        return (
          <div className="gd-summary-grid" key={currency}>
            {[
              { label: "Current unpaid earnings", value: balances.unpaid },
              { label: "Transferred to date", value: balances.paid },
              { label: "Pending earnings", value: balances.pending },
              { label: "Lifetime earnings", value: balances.lifetime },
            ].map((item) => (
              <article key={item.label}>
                <span>
                  {item.label} · {currency}
                </span>
                <strong>
                  <NumericValue
                    value={formatMoney({ amountMinor: item.value, currency })}
                  />
                </strong>
              </article>
            ))}
          </div>
        );
      })}
      <Link prefetch={false} href="/guide/transfers" className="gd-text-link">
        View transfer history
      </Link>
      <h2>Monthly progress</h2>
      <label className="gd-progress-month">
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
      <p>
        {progress.sales} confirmed sales ·{" "}
        {progress.earnings.map((amount) => formatMoney(amount)).join(" · ") ||
          "No confirmed earnings this month"}
      </p>
      <div className="gd-order-list">
        {progress.weeks.map((week) => (
          <article key={week.start}>
            <div>
              <strong>
                {week.start} – {week.end}
              </strong>
              <small>{week.sales} confirmed sales</small>
            </div>
            <strong>
              <NumericValue
                value={
                  week.earnings
                    .map((amount) => formatMoney(amount))
                    .join(" · ") || "—"
                }
              />
            </strong>
          </article>
        ))}
      </div>
      <h2>Confirmation sells</h2>
      {sales.length ? (
        sales.map((sale) => (
          <article className="gd-transfer-card" key={sale.id}>
            <SaleDetails sale={sale} />
          </article>
        ))
      ) : (
        <p>No sale confirmations yet.</p>
      )}
    </section>
  );
}

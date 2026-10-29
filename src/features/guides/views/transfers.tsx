"use client";

import Link from "next/link";
import { Fragment } from "react";
import { ArrowUpRight } from "lucide-react";
import { usePlatform } from "@/features/platform/store";
import { NumericValue } from "@/components/ui/numeric-value";
import {
  guideBalances,
  guideWalletCurrencies,
} from "@/features/platform/transfers";
import { formatMoney } from "@/lib/format";
import { TransferList } from "../components/transfer-list";

export function GuideTransfers() {
  const state = usePlatform();
  const guide =
    state.guides.find((g) => g.id === state.selectedGuide) ?? state.guides[0];
  const transfers = state.transfers.filter((t) => t.guideId === guide.id);
  const currencies = guideWalletCurrencies(guide, state.saleConfirmations);
  return (
    <section className="gd-subpage">
      <p className="gd-kicker">YOUR PAYMENTS, IN ONE PLACE</p>
      <h1>Bank transfers</h1>
      <p>See every payment update from IXITRI. Payouts are reviewed monthly.</p>
      <div className="gd-summary-grid gd-transfer-summary">
        {currencies.map((currency) => {
          const balance = guideBalances(
            guide,
            transfers,
            state.saleConfirmations,
            currency,
          );
          const money = (amountMinor: number) =>
            formatMoney({ amountMinor, currency });
          return (
            <Fragment key={currency}>
              <article>
                <span>Recorded paid transfers · {currency}</span>
                <strong>
                  <NumericValue value={money(balance.recordedPaid)} />
                </strong>
                <small>
                  {
                    transfers.filter(
                      (transfer) =>
                        transfer.status === "paid" &&
                        transfer.amount.currency === currency,
                    ).length
                  }{" "}
                  completed records
                </small>
              </article>
              <article>
                <span>Current unpaid earnings · {currency}</span>
                <strong>
                  <NumericValue value={money(balance.unpaid)} />
                </strong>
                <small>
                  {money(balance.pending)} awaiting review · Next monthly
                  review: {balance.nextPayoutDate}
                </small>
              </article>
            </Fragment>
          );
        })}
      </div>
      <div className="gd-section-title">
        <h2>Transfer history</h2>
        <span className="gd-fine-print">All statuses</span>
      </div>
      <TransferList transfers={transfers} />
      <Link prefetch={false} href="/guide/profile" className="gd-text-link">
        Payment preferences <ArrowUpRight size={16} />
      </Link>
    </section>
  );
}

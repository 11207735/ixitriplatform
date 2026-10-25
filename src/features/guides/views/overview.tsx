"use client";
import { getGuideSharingPath } from "../store-links";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ScanLine,
  MousePointer2,
  ShoppingBag,
  SlidersHorizontal,
  ChevronRight,
  Clock3,
  CheckCheck,
  ArrowUpRight,
} from "lucide-react";
import { usePlatform } from "@/features/platform/store";
import {
  guideWalletCurrencies,
  guideBalances,
} from "@/features/platform/transfers";
import { getShopProducts } from "@/features/platform/shop-catalog";
import { demoOrders } from "@/features/admin/fixtures";
import { NumericValue } from "@/components/ui/numeric-value";
import { formatMoney } from "@/lib/format";
import { PartnerDialog } from "@/features/partners/components/primitives";
import { partnerProfile, partnerTransactions } from "../fixtures";
import { TransferList } from "../components/transfer-list";
import { getGuideInbox } from "../inbox";
import { SaleDetails } from "../components/sale-details";
import { MessageAction } from "../components/message-action";
import { businessDate } from "@/features/platform/payout-schedule";

type Period = "all" | "weekly" | "daily" | "custom";
type Tab = "statistics" | "orders" | "payouts";
const tabs: Tab[] = ["statistics", "orders", "payouts"];

export function GuideOverview() {
  const state = usePlatform();
  const guide =
    state.guides.find((g) => g.id === state.selectedGuide) ?? state.guides[0];
  const balances = guideBalances(
    guide,
    state.transfers,
    state.saleConfirmations,
  );
  const transfers = state.transfers.filter((t) => t.guideId === guide.id);
  const messages = getGuideInbox(state, guide.id);
  const confirmations = (state.saleConfirmations ?? []).filter(
    (sale) => sale.guideId === guide.id,
  );
  const reportDay = businessDate();
  const weekStartDate = new Date(`${reportDay}T12:00:00Z`);
  weekStartDate.setUTCDate(
    weekStartDate.getUTCDate() - ((weekStartDate.getUTCDay() + 6) % 7),
  );
  const weekStart = weekStartDate.toISOString().slice(0, 10);
  const [period, setPeriod] = useState<Period>("weekly");
  const [tab, setTab] = useState<Tab>("statistics");
  const [filter, setFilter] = useState(false);
  const [from, setFrom] = useState(weekStart);
  const [to, setTo] = useState(reportDay);
  const [filterError, setFilterError] = useState("");
  const inPeriod = (date: string) =>
    period === "all" ||
    (period === "weekly"
      ? date >= weekStart && date <= reportDay
      : period === "daily"
        ? date === reportDay
        : date >= from && date <= to);
  const orders = demoOrders.filter(
    (o) => o.guideId === guide.id && inPeriod(o.date),
  );
  const transactions =
    guide.id === partnerProfile.id
      ? partnerTransactions.filter(
          (t) => inPeriod(t.date) && t.status !== "reversed",
        )
      : [];
  const periodEarnings =
    transactions.reduce((sum, t) => sum + t.commission.amountMinor, 0) +
    confirmations
      .filter(
        (sale) =>
          sale.currency === guide.lifetime.currency &&
          inPeriod(businessDate(new Date(sale.confirmedAt))),
      )
      .reduce((sum, sale) => sum + sale.totalAmountMinor, 0);
  const money = (amountMinor: number) =>
    formatMoney({ amountMinor, currency: guide.lifetime.currency });
  const earned = period === "all" ? guide.lifetime.amountMinor : periodEarnings;
  const sales =
    period === "all"
      ? guide.sales
      : orders.filter((o) => o.status === "verified").length +
        confirmations
          .filter((sale) => inPeriod(businessDate(new Date(sale.confirmedAt))))
          .reduce((sum, sale) => sum + sale.quantity, 0);
  const products = getShopProducts(state, guide.id).filter(
    (p) => p.status === "active",
  );
  const featured = products.find((p) => p.id === "IX-P101") ?? products[0];
  const periodLabel =
    period === "all"
      ? "Lifetime totals"
      : period === "weekly"
        ? `This week · ${weekStart} – ${reportDay}`
        : period === "daily"
          ? `Recorded activity · ${reportDay}`
          : `${from} – ${to}`;
  return (
    <>
      <section className="gd-earnings" aria-label="Guide earnings">
        <strong
          className="gd-earnings-value"
          data-testid="guide-total-earnings"
        >
          <NumericValue value={money(earned)} />
        </strong>
        {guideWalletCurrencies(guide, confirmations)
          .filter((currency) => currency !== guide.lifetime.currency)
          .map((currency) => (
            <p key={currency}>
              <NumericValue
                value={formatMoney({
                  amountMinor: confirmations
                    .filter(
                      (sale) =>
                        sale.currency === currency &&
                        inPeriod(businessDate(new Date(sale.confirmedAt))),
                    )
                    .reduce((sum, sale) => sum + sale.totalAmountMinor, 0),
                  currency,
                })}
              />
            </p>
          ))}
        <h1>{period === "all" ? "Total Earnings" : "Recorded Commissions"}</h1>
        <p>{guide.lifetime.currency} · Affiliate Sales</p>
      </section>
      <div className="gd-period-bar" aria-label="Dashboard period">
        {(["all", "weekly", "daily"] as const).map((value) => (
          <button
            key={value}
            className={period === value ? "active" : ""}
            aria-pressed={period === value}
            onClick={() => setPeriod(value)}
          >
            {value === "all" ? "All" : value === "weekly" ? "Weekly" : "Daily"}
          </button>
        ))}
        <button
          aria-pressed={period === "custom"}
          className={`gd-filter-button ${period === "custom" ? "active" : ""}`}
          onClick={() => {
            setFilterError("");
            setFilter(true);
          }}
        >
          <SlidersHorizontal size={18} />
          Filter
        </button>
      </div>
      <div className="gd-metrics">
        {[
          {
            label: "Total QR Visits",
            value: period === "all" ? guide.visits.toLocaleString("en") : "—",
            icon: ScanLine,
            tone: "green",
          },
          {
            label: "Etsy Clicks",
            value: period === "all" ? guide.clicks.toLocaleString("en") : "—",
            icon: MousePointer2,
            tone: "blue",
          },
          {
            label: confirmations.length ? "Confirmed Sales" : "Verified Sales",
            value: sales.toLocaleString("en"),
            icon: ShoppingBag,
            tone: "orange",
          },
        ].map((metric) => (
          <article className="gd-metric" key={metric.label}>
            <span className={`gd-metric-icon gd-${metric.tone}`}>
              <metric.icon size={25} strokeWidth={1.8} />
            </span>
            <span>{metric.label}</span>
            <strong>
              <NumericValue value={metric.value} />
            </strong>
          </article>
        ))}
      </div>
      <p className="gd-period-caption">
        {periodLabel}
        {period !== "all" && " · daily traffic is not recorded in this preview"}
      </p>
      <section className="gd-updates" aria-labelledby="guide-updates-heading">
        <div className="gd-section-title">
          <h2 id="guide-updates-heading">Guide Updates</h2>
          <Link href="/guide/messages">
            View All <ChevronRight size={19} />
          </Link>
        </div>
        <Link href="/guide/transfers" className="gd-text-link">
          View transfer history <ArrowUpRight size={16} />
        </Link>
        <div
          className="gd-update-tabs"
          role="tablist"
          aria-label="Guide updates"
        >
          {tabs.map((value) => (
            <button
              key={value}
              id={`gd-tab-${value}`}
              role="tab"
              aria-selected={tab === value}
              aria-controls="gd-update-panel"
              tabIndex={tab === value ? 0 : -1}
              className={tab === value ? "active" : ""}
              onClick={() => setTab(value)}
              onKeyDown={(event) => {
                if (
                  ["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)
                ) {
                  event.preventDefault();
                  const index =
                    event.key === "Home"
                      ? 0
                      : event.key === "End"
                        ? 2
                        : (tabs.indexOf(value) +
                            (event.key === "ArrowRight" ? 1 : 2)) %
                          3;
                  setTab(tabs[index]);
                  document.getElementById(`gd-tab-${tabs[index]}`)?.focus();
                }
              }}
            >
              {value === "statistics"
                ? "Statistics"
                : value === "orders"
                  ? "Orders"
                  : "Payouts"}
            </button>
          ))}
        </div>
        <div
          id="gd-update-panel"
          role="tabpanel"
          aria-labelledby={`gd-tab-${tab}`}
        >
          {tab === "statistics" && (
            <div className="gd-summary-grid">
              <article>
                <span>Current unpaid earnings</span>
                <strong data-testid="guide-unpaid">
                  {guideWalletCurrencies(guide, confirmations).map(
                    (currency) => (
                      <span className="gd-currency-value" key={currency}>
                        <NumericValue
                          value={formatMoney({
                            amountMinor: guideBalances(
                              guide,
                              state.transfers,
                              confirmations,
                              currency,
                            ).unpaid,
                            currency,
                          })}
                        />
                      </span>
                    ),
                  )}
                </strong>
                <progress
                  aria-label="Unpaid share of lifetime earnings"
                  value={balances.unpaid}
                  max={Math.max(guide.lifetime.amountMinor, 1)}
                />
                <p>
                  <Clock3 size={21} />
                  <span>
                    {money(balances.pending)} pending
                    <small>Awaiting settlement</small>
                  </span>
                </p>
              </article>
              <article>
                <span>Transferred to date</span>
                <strong>
                  {guideWalletCurrencies(guide, confirmations).map(
                    (currency) => (
                      <span className="gd-currency-value" key={currency}>
                        <NumericValue
                          value={formatMoney({
                            amountMinor: guideBalances(
                              guide,
                              state.transfers,
                              confirmations,
                              currency,
                            ).paid,
                            currency,
                          })}
                        />
                      </span>
                    ),
                  )}
                </strong>
                <progress
                  aria-label="Transferred share of lifetime earnings"
                  value={balances.paid}
                  max={Math.max(guide.lifetime.amountMinor, 1)}
                />
                <p>
                  <CheckCheck size={21} />
                  <span>
                    {money(balances.available)} available
                    <small>Ready for payout review</small>
                  </span>
                </p>
              </article>
            </div>
          )}
          {tab === "orders" && (
            <div className="gd-order-list">
              {confirmations
                .filter((sale) =>
                  inPeriod(businessDate(new Date(sale.confirmedAt))),
                )
                .map((sale) => (
                  <article key={sale.id}>
                    <div>
                      <strong>
                        {sale.quantity} {sale.quantity === 1 ? "sale" : "sales"}{" "}
                        · {sale.productTitle ?? sale.promoCode}
                      </strong>
                      <small>
                        {sale.reference || sale.id} ·{" "}
                        {businessDate(new Date(sale.confirmedAt))}
                      </small>
                    </div>
                    <div>
                      <strong>
                        <NumericValue
                          value={formatMoney({
                            amountMinor: sale.totalAmountMinor,
                            currency: sale.currency,
                          })}
                        />
                      </strong>
                      <small>Admin confirmed · pending payout review</small>
                    </div>
                  </article>
                ))}
              {!orders.length &&
                !confirmations.some((sale) =>
                  inPeriod(businessDate(new Date(sale.confirmedAt))),
                ) && (
                  <div className="gd-empty">
                    <ShoppingBag size={26} />
                    <strong>No recorded orders in this period</strong>
                  </div>
                )}
              {orders.map((order) => (
                <article key={order.id}>
                  <div>
                    <strong>
                      {state.products.find((p) => p.id === order.productId)
                        ?.title ?? order.productId}
                    </strong>
                    <small>
                      {order.date} · {order.id}
                    </small>
                  </div>
                  <div>
                    <strong>{formatMoney(order.commission)}</strong>
                    <small>{order.status.replaceAll("_", " ")}</small>
                  </div>
                </article>
              ))}
              <p className="gd-fine-print">
                {confirmations.length
                  ? "Includes sales confirmed by Admin. New earnings are pending payout review."
                  : "Recorded sample orders. Lifetime totals include historical sample activity."}
              </p>
            </div>
          )}
          {tab === "payouts" && (
            <>
              <TransferList
                transfers={transfers.filter((t) => inPeriod(t.paidAt))}
                compact
              />
              <Link className="gd-text-link" href="/guide/transfers">
                All bank transfers <ArrowUpRight size={16} />
              </Link>
            </>
          )}
        </div>
      </section>
      {confirmations.length > 0 && (
        <section className="gd-confirmed-sales" aria-label="Sale confirmations">
          <div className="gd-section-title">
            <h2>Confirmation sells</h2>
            <Link href="/guide/messages">View all confirmations</Link>
          </div>
          {guideWalletCurrencies(guide, confirmations)
            .filter((currency) => currency !== guide.lifetime.currency)
            .map((currency) => (
              <p key={currency}>
                {currency} confirmed earnings:{" "}
                <NumericValue
                  value={formatMoney({
                    amountMinor: confirmations
                      .filter((sale) => sale.currency === currency)
                      .reduce((sum, sale) => sum + sale.totalAmountMinor, 0),
                    currency,
                  })}
                />{" "}
                · pending monthly payout review
              </p>
            ))}
          {confirmations.slice(0, 3).map((sale) => (
            <article className="gd-transfer-card" key={sale.id}>
              <h3>Confirmation sells</h3>
              <SaleDetails sale={sale} />
              <p>Confirmed by Admin · pending payout review.</p>
            </article>
          ))}
        </section>
      )}
      {guide.status === "approved" ? (
        <Link href={getGuideSharingPath(guide)} className="gd-store-card">
          {featured && (
            <Image
              src={
                featured.id === "IX-P101" && !featured.localOnly
                  ? "/storefront/luxury/morocco-scrapbook-cover.png"
                  : featured.image.src
              }
              width={74}
              height={82}
              alt={featured.title}
              unoptimized={featured.image.src.startsWith("data:")}
            />
          )}
          <span>
            <strong>My store</strong>
            <span>{featured?.title ?? "Your IXITRI collection"}</span>
            <small>{guide.sales} verified sales</small>
          </span>
          <ChevronRight size={23} />
        </Link>
      ) : (
        <div className="gd-empty">
          <strong>Your application is {guide.status}</strong>
          <p>Your store becomes available after approval.</p>
        </div>
      )}
      {messages[0] && (
        <>
          <Link className="gd-latest-message" href="/guide/messages">
            <strong>
              {messages[0].pinned ? "Pinned · " : ""}
              {messages[0].title}
            </strong>
            <span>{messages[0].body}</span>
            <ChevronRight size={20} />
          </Link>
          <MessageAction update={messages[0]} />
        </>
      )}
      {filter && (
        <PartnerDialog
          title="Filter recorded activity"
          onClose={() => setFilter(false)}
        >
          <form
            className="gd-filter-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (!from || !to || from > to) {
                setFilterError(
                  "Choose a start date on or before the end date.",
                );
                return;
              }
              setPeriod("custom");
              setFilter(false);
            }}
          >
            <p>
              Filter the sample commission, order and transfer records by date.
              QR visits and Etsy clicks are available as lifetime totals only.
            </p>
            <label>
              From
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                required
              />
            </label>
            <label>
              To
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                required
              />
            </label>
            {filterError && <p role="alert">{filterError}</p>}
            <button className="gd-primary" type="submit">
              Apply filter
            </button>
          </form>
        </PartnerDialog>
      )}
    </>
  );
}

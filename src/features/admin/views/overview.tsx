"use client";
import Link from "next/link";
import {
  ScanLine,
  MousePointer2,
  ShoppingBag,
  CircleDollarSign,
  ArrowUpRight,
  ShieldCheck,
  Mail,
  RefreshCw,
} from "lucide-react";
import { useState } from "react";
import { GuideApplicationsView } from "./applications";
import { monthlyPayoutDate } from "@/features/platform/payout-schedule";
import { useAdminDemo } from "../demo-context";
import { metrics, demoOrders } from "../fixtures";
import { StatCard } from "../components/stat-card";
import { AnalyticsChart } from "../components/analytics-chart";
import { PerformancePanel } from "../components/performance-panel";
import { Panel, SearchToolbar, StatusBadge } from "../components/primitives";
import { DataTable } from "../components/data-table";
import { formatMoney } from "@/lib/format";
import { ProductCover } from "../components/product-cover";
import { SaleConfirmationTotals } from "./confirm-sales";
export function Overview() {
  const { days, products, notify } = useAdminDemo();
  const { current, previous } = metrics(days);
  const [query, setQuery] = useState("");
  const change = (a: number, b: number) => ((a - b) / b) * 100;
  const money = (value: number) =>
    formatMoney({ amountMinor: value, currency: "USD" });
  return (
    <>
      <SaleConfirmationTotals />
      <div className="ad-kpi-grid">
        <StatCard
          label="TOTAL REFERRAL VISITS"
          value={current.visits.toLocaleString("en")}
          change={change(current.visits, previous.visits)}
          detail="vs. previous period · demo"
          icon={ScanLine}
        />
        <StatCard
          label="ETSY OUTBOUND CLICKS"
          value={current.clicks.toLocaleString("en")}
          change={change(current.clicks, previous.clicks)}
          detail="Outbound events, not purchases"
          icon={MousePointer2}
        />
        <StatCard
          label="VERIFIED ETSY SALES"
          value={current.orders.toLocaleString("en")}
          change={change(current.orders, previous.orders)}
          detail={`${money(current.revenueMinor)} attributed revenue · demo`}
          icon={ShoppingBag}
        />
        <StatCard
          label="GUIDE COMMISSIONS"
          value={money(current.commissionMinor)}
          change={change(current.commissionMinor, previous.commissionMinor)}
          detail="Period earnings · demo, no ledger"
          icon={CircleDollarSign}
        />
      </div>
      <div className="ad-analytics-grid">
        <AnalyticsChart />
        <PerformancePanel />
      </div>
      <GuideApplicationsView compact />
      <div className="ad-overview-bottom">
        <div className="ad-next-steps">
          <Panel
            title="Your next steps"
            subtitle="Keep every connection accountable"
            actions={<ShieldCheck size={22} className="ad-green" />}
          >
            <Link className="ad-next-step" href="/admin/commissions">
              <span className="ad-soft-icon">
                <ShoppingBag size={19} />
              </span>
              <span>
                <strong>Review fixed commissions</strong>
                <small>Product payouts and earning records</small>
              </span>
              <ArrowUpRight size={17} />
            </Link>
            <Link className="ad-next-step" href="/admin/applications">
              <span className="ad-soft-icon">
                <ScanLine size={19} />
              </span>
              <span>
                <strong>Meet your next guide partner</strong>
                <small>Verification codes and approvals</small>
              </span>
              <ArrowUpRight size={17} />
            </Link>
            <Link className="ad-next-step" href="/admin/messages">
              <span className="ad-soft-icon">
                <Mail size={19} />
              </span>
              <span>
                <strong>Encourage your guide partners</strong>
                <small>Targeted support and performance tips</small>
              </span>
              <ArrowUpRight size={17} />
            </Link>
          </Panel>
          <div className="ad-settlement-card">
            <span className="ad-kicker">COMMISSION SNAPSHOT · DEMO</span>
            <div>
              <span>
                Pending <strong>{money(6000)}</strong>
              </span>
              <span>
                Available <strong>{money(8800)}</strong>
              </span>
            </div>
            <p>
              Weekly earnings accumulate for monthly payouts. Next review:{" "}
              {monthlyPayoutDate()} (Morocco time).
            </p>
            <Link href="/admin/wallets">
              Review guide progress <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
        <Panel
          title="Product collection"
          subtitle={`${products.length} digital products · demo session`}
          actions={
            <Link href="/admin/products" className="ad-text-link">
              Manage products <ArrowUpRight size={15} />
            </Link>
          }
        >
          <SearchToolbar
            value={query}
            onChange={setQuery}
            placeholder="Search collection"
          >
            <button
              className="ad-button ad-small-button"
              onClick={() => {
                setQuery("");
                notify("Collection filters reset. No live data was fetched.");
              }}
            >
              <RefreshCw size={15} /> Reset
            </button>
          </SearchToolbar>
          <DataTable
            label="Product collection"
            pageSize={3}
            rows={products.filter((p) =>
              p.title.toLowerCase().includes(query.toLowerCase()),
            )}
            columns={[
              {
                key: "product",
                label: "Product info",
                render: (p) => (
                  <div className="ad-product-cell">
                    <ProductCover cover={p.cover} title={p.title} />
                    <span>
                      <strong>{p.title}</strong>
                      <small>{p.languages.join(" / ")}</small>
                    </span>
                  </div>
                ),
              },
              {
                key: "price",
                label: "Price",
                render: (p) => formatMoney(p.price),
              },
              {
                key: "commission",
                label: "Commission",
                render: (p) => formatMoney(p.commission),
              },
              {
                key: "status",
                label: "Status",
                render: (p) => <StatusBadge status={p.status} />,
              },
            ]}
          />
        </Panel>
      </div>
      <Panel
        title="Recent Etsy order reviews"
        subtitle="Synthetic review states; no actual order verification has taken place"
        actions={
          <Link className="ad-text-link" href="/admin/etsy-orders">
            All orders <ArrowUpRight size={15} />
          </Link>
        }
      >
        <DataTable
          label="Recent order reviews"
          pageSize={3}
          rows={demoOrders}
          columns={[
            {
              key: "order",
              label: "Etsy order",
              render: (r) => <span className="ad-mono">{r.id}</span>,
            },
            {
              key: "code",
              label: "Applied code",
              render: (r) => <span className="ad-mono">{r.code}</span>,
            },
            {
              key: "amount",
              label: "Order total",
              render: (r) => formatMoney(r.amount),
            },
            { key: "date", label: "Order date", render: (r) => r.date },
            {
              key: "status",
              label: "Verification",
              render: (r) => <StatusBadge status={r.status} />,
            },
          ]}
        />
      </Panel>
    </>
  );
}

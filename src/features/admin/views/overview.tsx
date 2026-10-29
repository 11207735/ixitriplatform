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
import { useAdmin } from "../admin-context";
import { useAdminTraffic } from "../use-admin-traffic";
import { usePlatform } from "@/features/platform/store";
import {
  periodSales,
  moneyTotals,
  walletTotals,
} from "@/features/platform/reporting";
import { confirmationTotals } from "@/features/platform/guide-progress";
import { ConfirmedSaleOrders } from "../components/confirmed-sale-orders";
import { StatCard } from "../components/stat-card";
import { AnalyticsChart } from "../components/analytics-chart";
import { PerformancePanel } from "../components/performance-panel";
import { Panel, SearchToolbar, StatusBadge } from "../components/primitives";
import { DataTable } from "../components/data-table";
import { formatMoney } from "@/lib/format";
import { ProductCover } from "../components/product-cover";
import { SaleConfirmationTotals } from "./confirm-sales";
export function Overview() {
  const { days, products, notify, shared } = useAdmin();
  const traffic = useAdminTraffic(shared);
  const state = usePlatform();
  const sales = periodSales(state, days);
  const [query, setQuery] = useState("");
  return (
    <>
      <SaleConfirmationTotals />
      <div className="ad-kpi-grid">
        <StatCard
          label="TOTAL REFERRAL VISITS"
          value={(
            traffic?.visits ??
            state.guides.reduce((total, guide) => total + guide.visits, 0)
          ).toLocaleString("en")}
          detail={
            traffic ? "Recorded customer visits" : "No tracking data available"
          }
          icon={ScanLine}
        />
        <StatCard
          label="ETSY OUTBOUND CLICKS"
          value={(
            traffic?.clicks ??
            state.guides.reduce((total, guide) => total + guide.clicks, 0)
          ).toLocaleString("en")}
          detail={
            traffic ? "Recorded Etsy clicks" : "No tracking data available"
          }
          icon={MousePointer2}
        />
        <StatCard
          label="ADMIN CONFIRMED SALES"
          value={sales
            .reduce((sum, sale) => sum + sale.quantity, 0)
            .toLocaleString("en")}
          detail={
            sales.length
              ? `Recorded in the last ${days} days`
              : "No sales recorded"
          }
          icon={ShoppingBag}
        />
        <StatCard
          label="GUIDE COMMISSIONS"
          value={moneyTotals(confirmationTotals(sales))}
          detail={`Recorded commissions · last ${days} days`}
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
            <span className="ad-kicker">COMMISSION SNAPSHOT</span>
            <div>
              <span>
                Pending{" "}
                <strong>{moneyTotals(walletTotals(state, "pending"))}</strong>
              </span>
              <span>
                Available{" "}
                <strong>{moneyTotals(walletTotals(state, "available"))}</strong>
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
          subtitle={`${products.length} recorded products`}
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
                notify("Collection filters reset.");
              }}
            >
              <RefreshCw size={15} /> Reset
            </button>
          </SearchToolbar>
          <DataTable
            label="Product collection"
            emptyTitle="No products yet"
            emptyDescription="Add a product to start building the catalog."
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
      <ConfirmedSaleOrders />
    </>
  );
}

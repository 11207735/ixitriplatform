"use client";
import { useState } from "react";
import {
  FolderDown,
  Eye,
  ScanLine,
  MousePointer2,
  ShoppingBag,
  CircleDollarSign,
} from "lucide-react";
import { useAdminDemo } from "../demo-context";
import { rangeData, previousData, metrics } from "../fixtures";
import { AnalyticsChart } from "../components/analytics-chart";
import { PerformancePanel } from "../components/performance-panel";
import { DataTable } from "../components/data-table";
import {
  Panel,
  SectionIntro,
  BackendNotice,
  SearchToolbar,
  Modal,
  DetailGrid,
  CopyControl,
} from "../components/primitives";
import { StatCard } from "../components/stat-card";
import { exportDemoReport } from "../components/export";
import { formatMoney } from "@/lib/format";
export function AnalyticsView({
  kind,
}: {
  kind: "referrals" | "traffic" | "sales" | "reports";
}) {
  const { days, guides, notify } = useAdminDemo();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const { current, previous } = metrics(days);
  const money = (n: number) => formatMoney({ amountMinor: n, currency: "USD" });
  const delta = (a: number, b: number) => ((a - b) / b) * 100;
  const guide = guides.find((g) => g.id === selected);
  const rows = rangeData(days)
    .map((row) => ({ ...row, id: row.date }))
    .toReversed();
  const title = {
    referrals: "Trace the local connection",
    traffic: "Understand the referral journey",
    sales: "Sales backed by evidence",
    reports: "A clear record of your activity",
  }[kind];
  return (
    <>
      <SectionIntro
        title={title}
        description={`Explicit sample data · ${days}-day period ending October 10, 2026.`}
        actions={
          kind === "reports" ? (
            <button
              className="ad-button ad-primary"
              onClick={() => {
                exportDemoReport(days);
                notify(
                  "Sample CSV downloaded. Production exports require server-side authorization.",
                );
              }}
            >
              <FolderDown size={17} /> Download demo CSV
            </button>
          ) : undefined
        }
      />
      <BackendNotice>
        Visits and clicks are analytics events, not proof of a completed
        purchase. Verified-sale figures below illustrate a future evidence-based
        reporting state.
      </BackendNotice>
      {kind === "traffic" && (
        <div className="ad-analytics-grid">
          <AnalyticsChart />
          <PerformancePanel />
        </div>
      )}
      {kind === "sales" && (
        <>
          <div className="ad-kpi-grid">
            <StatCard
              label="ATTRIBUTED ORDERS · DEMO"
              value={String(current.orders)}
              change={delta(current.orders, previous.orders)}
              detail="Evidence-based state illustration"
              icon={ShoppingBag}
            />
            <StatCard
              label="ATTRIBUTED REVENUE · USD"
              value={money(current.revenueMinor)}
              change={delta(current.revenueMinor, previous.revenueMinor)}
              detail="Single currency · demo"
              icon={CircleDollarSign}
            />
            <StatCard
              label="REFERRAL VISITS · DEMO"
              value={current.visits.toLocaleString("en")}
              change={delta(current.visits, previous.visits)}
              detail="Analytics only, not orders"
              icon={ScanLine}
            />
            <StatCard
              label="ETSY CLICKS · DEMO"
              value={current.clicks.toLocaleString("en")}
              change={delta(current.clicks, previous.clicks)}
              detail="No checkout tracking on Etsy"
              icon={MousePointer2}
            />
          </div>
          <Panel
            title="Daily attributed orders"
            subtitle="Synthetic counts to illustrate verified sales reporting"
          >
            <div
              className="ad-bar-chart"
              role="img"
              aria-label={`Sample verified orders across ${days} days`}
            >
              {rangeData(days).map((r) => (
                <div
                  key={r.date}
                  title={`${r.date}: ${r.orders} illustrative orders`}
                >
                  <span style={{ height: `${r.orders * 10}%` }} />
                </div>
              ))}
            </div>
            <div className="ad-chart-access">
              <span>{rows.at(-1)!.date}</span>
              <span>{rows[0].date}</span>
            </div>
          </Panel>
        </>
      )}
      {kind === "referrals" ? (
        <Panel
          title="Guide referral activity"
          subtitle="Lifetime fixture totals · independent of selected-period chart"
        >
          <SearchToolbar
            value={query}
            onChange={setQuery}
            placeholder="Search guide or referral code"
          />
          <DataTable
            label="Guide referral activity"
            rows={guides.filter((g) =>
              `${g.name} ${g.code}`.toLowerCase().includes(query.toLowerCase()),
            )}
            columns={[
              {
                key: "guide",
                label: "Guide",
                render: (g) => <strong>{g.name}</strong>,
              },
              {
                key: "code",
                label: "Referral code",
                render: (g) => <span className="ad-mono">{g.code}</span>,
              },
              {
                key: "visits",
                label: "Visits",
                render: (g) => g.visits.toLocaleString("en"),
              },
              {
                key: "clicks",
                label: "Etsy clicks",
                render: (g) => g.clicks.toLocaleString("en"),
              },
              {
                key: "rate",
                label: "Click-through rate",
                render: (g) =>
                  g.visits
                    ? `${((g.clicks / g.visits) * 100).toFixed(1)}%`
                    : "—",
              },
              {
                key: "details",
                label: "Details",
                render: (g) => (
                  <button
                    className="ad-icon-button"
                    aria-label={`View referrals for ${g.name}`}
                    onClick={() => setSelected(g.id)}
                  >
                    <Eye size={17} />
                  </button>
                ),
              },
            ]}
          />
        </Panel>
      ) : (
        <Panel
          title={
            kind === "reports" ? "Sample reporting preview" : "Daily metrics"
          }
          subtitle="No live visitor, buyer or private evidence data"
        >
          <SearchToolbar
            value={query}
            onChange={setQuery}
            placeholder="Filter by date (YYYY-MM-DD)"
          >
            <span className="ad-caption">{days} days · USD</span>
          </SearchToolbar>
          <DataTable
            label="Daily analytics samples"
            pageSize={10}
            rows={rows.filter((r) => r.date.includes(query))}
            columns={[
              { key: "date", label: "Date", render: (r) => r.date },
              {
                key: "visits",
                label: "Referral visits",
                render: (r) => r.visits,
              },
              { key: "clicks", label: "Etsy clicks", render: (r) => r.clicks },
              {
                key: "orders",
                label: "Verified orders (demo)",
                render: (r) => r.orders,
              },
              {
                key: "revenue",
                label: "Revenue (demo USD)",
                render: (r) => money(r.revenueMinor),
              },
              {
                key: "commission",
                label: "Commission (demo USD)",
                render: (r) => money(r.commissionMinor),
              },
            ]}
          />
        </Panel>
      )}
      {kind === "reports" && (
        <div className="ad-notice">
          Demo exports contain only this synthetic daily dataset. Real reports
          must be role-authorized, currency-separated and exclude private order
          evidence by default.
        </div>
      )}
      {guide && (
        <Modal
          title="Referral details preview"
          onClose={() => setSelected(null)}
        >
          <DetailGrid
            items={[
              ["Guide", guide.name],
              ["Permanent code", guide.code],
              ["Lifetime sample visits", guide.visits],
              ["Lifetime sample clicks", guide.clicks],
              ["Illustrative verified orders", guide.sales],
              [
                "Event source",
                "Synthetic fixture only; no device/IP/customer information is collected.",
              ],
            ]}
          />
          <CopyControl value={guide.code} label="Copy guide code" />
          <Panel title="Sample daily event pattern">
            <DataTable
              label="Sample referral event pattern"
              pageSize={5}
              rows={previousData(7).map((r) => ({ ...r, id: r.date }))}
              columns={[
                { key: "date", label: "Date", render: (r) => r.date },
                {
                  key: "visits",
                  label: "Demo visits",
                  render: (r) => r.visits,
                },
                {
                  key: "clicks",
                  label: "Demo clicks",
                  render: (r) => r.clicks,
                },
              ]}
            />
          </Panel>
          <p className="ad-caption">
            The pattern above is a layout sample, not linked to this guide’s
            lifetime totals. Order attribution must use authentic applied-coupon
            evidence.
          </p>
        </Modal>
      )}
    </>
  );
}

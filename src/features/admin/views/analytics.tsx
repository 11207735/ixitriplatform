"use client";
import { FolderDown } from "lucide-react";
import { useAdmin } from "../admin-context";
import { usePlatform } from "@/features/platform/store";
import { periodSales, dailySales } from "@/features/platform/reporting";
import { AnalyticsChart } from "../components/analytics-chart";
import { PerformancePanel } from "../components/performance-panel";
import { DataTable } from "../components/data-table";
import { Panel, SectionIntro, BackendNotice } from "../components/primitives";
import { exportPlatformReport } from "../components/export";
import { formatMoney } from "@/lib/format";
export function AnalyticsView({
  kind,
}: {
  kind: "referrals" | "traffic" | "sales" | "reports";
}) {
  const { days, notify } = useAdmin();
  const state = usePlatform();
  const rows = dailySales(periodSales(state, days)).toReversed();
  return (
    <>
      <SectionIntro
        title={
          {
            referrals: "Guide referral activity",
            traffic: "Referral traffic",
            sales: "Recorded sales",
            reports: "Platform reports",
          }[kind]
        }
        description={`Recorded platform data · last ${days} days.`}
        actions={
          kind === "reports" ? (
            <button
              className="ad-button ad-primary"
              onClick={() => {
                exportPlatformReport(state, days);
                notify("Recorded sales report downloaded.");
              }}
            >
              <FolderDown size={17} /> Download CSV
            </button>
          ) : undefined
        }
      />
      <BackendNotice>
        Sales and guide earnings come from Admin confirmations. Etsy
        verification and order revenue are unavailable. No tracking data
        available for referral visits or outbound clicks.
      </BackendNotice>
      <div className="ad-analytics-grid">
        <AnalyticsChart />
        <PerformancePanel />
      </div>
      <Panel
        title="Daily confirmed sales"
        subtitle="Commissions are reported separately for each currency."
      >
        <DataTable
          label="Daily confirmed sales"
          rows={rows}
          emptyTitle="No sales recorded"
          emptyDescription="Confirmed sales will appear here."
          columns={[
            { key: "date", label: "Date", render: (row) => row.date },
            {
              key: "sales",
              label: "Confirmed sales",
              render: (row) => row.sales,
            },
            {
              key: "commission",
              label: "Guide commissions",
              render: (row) =>
                formatMoney({
                  amountMinor: row.commissionMinor,
                  currency: row.currency,
                }),
            },
          ]}
        />
      </Panel>
    </>
  );
}

import { guideProgress } from "@/features/platform/guide-progress";
import type { SaleConfirmation } from "@/features/platform/sale-confirmations";
import { formatMoney } from "@/lib/format";
import { NumericValue } from "@/components/ui/numeric-value";
import { DataTable } from "./data-table";

export function GuideProgress({
  sales,
  guideId,
  month,
}: {
  sales: SaleConfirmation[];
  guideId: string;
  month: string;
}) {
  const progress = guideProgress(sales, guideId, month);
  return (
    <div className="ad-guide-progress">
      <p>
        <strong>
          <NumericValue value={progress.sales} />
        </strong>{" "}
        confirmed sales ·{" "}
        {progress.earnings.map((amount) => formatMoney(amount)).join(" · ") ||
          "No earnings"}{" "}
        · {month}
      </p>
      <DataTable
        preview={false}
        label="Weekly confirmed sales"
        rows={progress.weeks.map((week) => ({ ...week, id: week.start }))}
        columns={[
          {
            key: "week",
            label: "Week",
            render: (week) => `${week.start} – ${week.end}`,
          },
          {
            key: "sales",
            label: "Confirmed sales",
            render: (week) => <NumericValue value={week.sales} />,
          },
          {
            key: "earnings",
            label: "Earnings",
            render: (week) =>
              week.earnings.map((amount) => formatMoney(amount)).join(" · ") ||
              "—",
          },
          {
            key: "progress",
            label: "Share of month",
            render: (week) => (
              <progress
                aria-label={`Weekly share ${week.start}`}
                value={week.sales}
                max={Math.max(progress.sales, 1)}
              />
            ),
          },
        ]}
      />
    </div>
  );
}

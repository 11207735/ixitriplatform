import type { PlatformState } from "@/features/platform/store";
import { dailySales, periodSales } from "@/features/platform/reporting";
/** Export recorded daily totals only; unavailable traffic and revenue stay absent. */
export function exportPlatformReport(state: PlatformState, days: number) {
  const csv = [
    "date,confirmed_sales,commission_minor,currency",
    ...dailySales(periodSales(state, days)).map(
      (row) =>
        `${row.date},${row.sales},${row.commissionMinor},${row.currency}`,
    ),
  ].join("\r\n");
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `ixitri-sales-report-${days}days.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

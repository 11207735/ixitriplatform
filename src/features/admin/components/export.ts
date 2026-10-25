import { rangeData } from "../fixtures";
/** Only trusted synthetic values are exported. Never export private evidence in the public demo. */
export function exportDemoReport(days: number) {
  const rows = rangeData(days);
  const csv = [
    "dataset,date,referral_visits,outbound_etsy_clicks,illustrative_verified_orders,revenue_minor_usd,commission_minor_usd",
    ...rows.map(
      (r) =>
        `DEMO,${r.date},${r.visits},${r.clicks},${r.orders},${r.revenueMinor},${r.commissionMinor}`,
    ),
  ].join("\r\n");
  const url = URL.createObjectURL(
    new Blob([csv], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `ixitri-DEMO-report-${days}days.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

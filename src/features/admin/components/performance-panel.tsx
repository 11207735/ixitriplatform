"use client";
import { NumericValue } from "@/components/ui/numeric-value";
import { ChartColumnIncreasing, ArrowUpRight } from "lucide-react";
import { metrics } from "../fixtures";
import { useAdminDemo } from "../demo-context";
export function PerformancePanel() {
  const { days } = useAdminDemo();
  const { current } = metrics(days);
  const ctr = (current.clicks / current.visits) * 100,
    attribution = (current.orders / current.clicks) * 100;
  return (
    <section className="ad-panel ad-performance">
      <div className="ad-performance-top">
        <div>
          <p className="ad-kicker">LANDING-TO-ETSY RATE</p>
          <strong>{ctr.toFixed(1)}%</strong>
          <span className="ad-trend positive">
            <ArrowUpRight size={13} /> Demo
          </span>
        </div>
        <span className="ad-stat-icon">
          <ChartColumnIncreasing size={22} />
        </span>
      </div>
      {[
        {
          label: "Referral page visits",
          value: current.visits.toLocaleString("en"),
          caption: "Recorded landing events · sample",
          width: 100,
        },
        {
          label: "Etsy outbound clicks",
          value: current.clicks.toLocaleString("en"),
          caption: `${ctr.toFixed(1)}% landing-to-Etsy click-through`,
          width: ctr,
        },
        {
          label: "Verified attributed orders",
          value: current.orders.toLocaleString("en"),
          caption: "Illustrative verified state · evidence required",
          width: (current.orders / current.visits) * 100,
        },
        {
          label: "Attributed orders / clicks",
          value: `${attribution.toFixed(1)}%`,
          caption: "Sample ratio; not a visitor purchase conversion",
          width: attribution,
        },
      ].map((item) => (
        <div className="ad-performance-row" key={item.label}>
          <div>
            <h3>{item.label}</h3>
            <strong>
              <NumericValue value={item.value} />
            </strong>
          </div>
          <p>{item.caption}</p>
          <div className="ad-progress">
            <span style={{ width: `${item.width}%` }} />
          </div>
        </div>
      ))}
    </section>
  );
}

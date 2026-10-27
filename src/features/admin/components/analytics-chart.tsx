"use client";
import { useId } from "react";
import { ChartNoAxesCombined } from "lucide-react";
import { usePlatform } from "@/features/platform/store";
import { periodSales, dailySales } from "@/features/platform/reporting";
import { useAdmin } from "../admin-context";
import { Panel, EmptyState } from "./primitives";
export function AnalyticsChart() {
  const state = usePlatform();
  const gradient = useId().replaceAll(":", "");
  const { days } = useAdmin();
  const rows = dailySales(periodSales(state, days));
  const dates = [...new Set(rows.map((row) => row.date))].map((date) => ({
    date,
    sales: rows
      .filter((row) => row.date === date)
      .reduce((sum, row) => sum + row.sales, 0),
  }));
  const max = Math.max(1, ...dates.map((row) => row.sales));
  const width = 760,
    height = 280,
    left = 49,
    right = 15,
    top = 15,
    bottom = 36;
  const first = dates.length ? Date.parse(dates[0].date) : 0;
  const last = dates.length ? Date.parse(dates[dates.length - 1].date) : first;
  const x = (date: string) =>
    left +
    (last === first ? 0.5 : (Date.parse(date) - first) / (last - first)) *
      (width - left - right);
  const y = (sales: number) =>
    top + (1 - sales / max) * (height - top - bottom);
  const path = dates
    .map((row, index) => `${index ? "L" : "M"}${x(row.date)},${y(row.sales)}`)
    .join(" ");
  return (
    <Panel className="ad-analytics-panel">
      <div className="ad-chart-heading">
        <div>
          <p className="ad-kicker">RECORDED SALES</p>
          <strong>
            {dates
              .reduce((total, row) => total + row.sales, 0)
              .toLocaleString("en")}
          </strong>
          <span className="ad-muted">
            {" "}
            admin confirmations · last {days} days
          </span>
        </div>
        <span className="ad-stat-icon">
          <ChartNoAxesCombined size={23} />
        </span>
      </div>
      {dates.length ? (
        <>
          <div className="ad-chart-toolbar">
            <span className="ad-muted">Recorded dates only · Morocco time</span>
            <div className="ad-chart-legend">
              <span>
                <i /> Confirmed sales
              </span>
            </div>
          </div>
          <div className="ad-chart-area">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              role="img"
              aria-label="Recorded sales by date"
            >
              <defs>
                <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#39c878" stopOpacity=".22" />
                  <stop offset="100%" stopColor="#39c878" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[0, max].map((value) => (
                <g key={value}>
                  <line
                    x1={left}
                    x2={width - right}
                    y1={y(value)}
                    y2={y(value)}
                    stroke="#edf0ee"
                  />
                  <text
                    x={left - 10}
                    y={y(value) + 4}
                    textAnchor="end"
                    fontSize="10"
                    fill="#7e8d83"
                  >
                    {value}
                  </text>
                </g>
              ))}
              {dates.length > 1 && (
                <>
                  <path
                    d={`${path} L${x(dates[dates.length - 1].date)},${height - bottom} L${x(dates[0].date)},${height - bottom} Z`}
                    fill={`url(#${gradient})`}
                  />
                  <path d={path} fill="none" stroke="#39c878" strokeWidth="3" />
                </>
              )}
              {dates.map((row) => (
                <circle
                  key={row.date}
                  cx={x(row.date)}
                  cy={y(row.sales)}
                  r="4"
                  fill="#39c878"
                >
                  <title>
                    {row.date}: {row.sales} confirmed sales
                  </title>
                </circle>
              ))}
              {[...new Set([dates[0].date, dates[dates.length - 1].date])].map(
                (date) => (
                  <text
                    key={date}
                    x={x(date)}
                    y={height - 12}
                    textAnchor={
                      first === last
                        ? "middle"
                        : date === dates[0].date
                          ? "start"
                          : "end"
                    }
                    fontSize="10"
                    fill="#7e8d83"
                  >
                    {date}
                  </text>
                ),
              )}
            </svg>
          </div>
          <div className="ad-chart-access">
            Sales come from saved Admin confirmations. No traffic or conversion
            estimates.
          </div>
        </>
      ) : (
        <EmptyState
          title="No sales recorded"
          description="Confirmed sales will appear here."
        />
      )}
    </Panel>
  );
}

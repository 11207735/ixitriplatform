"use client";
import { useId, useState } from "react";
import { ChartNoAxesCombined } from "lucide-react";
import { rangeData, previousData, metrics } from "../fixtures";
import { useAdminDemo } from "../demo-context";
import { Panel } from "./primitives";
export function AnalyticsChart() {
  const { days } = useAdminDemo();
  const [series, setSeries] = useState<"both" | "visits" | "clicks">("both");
  const [compare, setCompare] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const uid = useId().replaceAll(":", "");
  const rows = rangeData(days);
  const previous = previousData(days);
  const { current } = metrics(days);
  const index = Math.min(active ?? Math.floor(days * 0.35), days - 1);
  const row = rows[index];
  const width = 760,
    height = 280,
    left = 49,
    right = 15,
    top = 15,
    bottom = 36;
  const max =
    Math.ceil(
      Math.max(...rows.map((r) => r.visits), ...previous.map((r) => r.visits)) /
        100,
    ) * 100;
  const x = (i: number) => left + (i * (width - left - right)) / (days - 1);
  const y = (n: number) => top + (1 - n / max) * (height - top - bottom);
  const line = (values: number[]) =>
    values.map((n, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(n)}`).join(" ");
  const area = (values: number[]) =>
    `${line(values)} L${x(days - 1)},${height - bottom} L${left},${height - bottom} Z`;
  const visits = rows.map((r) => r.visits),
    clicks = rows.map((r) => r.clicks);
  const formatDate = (date: string) =>
    new Intl.DateTimeFormat("en", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${date}T00:00:00Z`));
  return (
    <Panel className="ad-analytics-panel">
      <div className="ad-chart-heading">
        <div>
          <p className="ad-kicker">REFERRAL ACTIVITY</p>
          <strong>{current.visits.toLocaleString("en")}</strong>
          <span className="ad-muted"> visits in this period</span>
        </div>
        <span className="ad-stat-icon">
          <ChartNoAxesCombined size={23} />
        </span>
      </div>
      <div className="ad-chart-toolbar">
        <select
          aria-label="Chart series"
          value={series}
          onChange={(event) => setSeries(event.target.value as typeof series)}
        >
          <option value="both">Visits & clicks</option>
          <option value="visits">Referral visits</option>
          <option value="clicks">Etsy clicks</option>
        </select>
        <label className="ad-check">
          <input
            type="checkbox"
            checked={compare}
            onChange={(event) => setCompare(event.target.checked)}
          />{" "}
          Previous period
        </label>
        <div className="ad-chart-legend">
          <span>
            <i /> Visits
          </span>
          <span>
            <i /> Clicks
          </span>
        </div>
      </div>
      <div className="ad-chart-area">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          aria-label="Daily sample referral visits and outbound clicks"
          role="img"
          onPointerMove={(event) => {
            const bounds = event.currentTarget.getBoundingClientRect();
            const pos = ((event.clientX - bounds.left) / bounds.width) * width;
            setActive(
              Math.max(
                0,
                Math.min(
                  days - 1,
                  Math.round(
                    ((pos - left) / (width - left - right)) * (days - 1),
                  ),
                ),
              ),
            );
          }}
        >
          <defs>
            <linearGradient id={`${uid}-visits`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#39c878" stopOpacity=".22" />
              <stop offset="100%" stopColor="#39c878" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`${uid}-clicks`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4faaa0" stopOpacity=".18" />
              <stop offset="100%" stopColor="#4faaa0" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0, 0.25, 0.5, 0.75, 1].map((t) => (
            <g key={t}>
              <line
                x1={left}
                x2={width - right}
                y1={y(max * t)}
                y2={y(max * t)}
                stroke="#edf0ee"
                strokeDasharray="4 5"
              />
              <text
                x={left - 10}
                y={y(max * t) + 4}
                textAnchor="end"
                fill="#84908b"
                fontSize="11"
              >
                {Math.round(max * t)}
              </text>
            </g>
          ))}
          {series !== "clicks" && (
            <>
              <path d={area(visits)} fill={`url(#${uid}-visits)`} />
              <path
                d={line(visits)}
                stroke="#39c878"
                strokeWidth="2.5"
                fill="none"
              />
            </>
          )}
          {series !== "visits" && (
            <>
              <path d={area(clicks)} fill={`url(#${uid}-clicks)`} />
              <path
                d={line(clicks)}
                stroke="#4faaa0"
                strokeWidth="2"
                fill="none"
              />
            </>
          )}
          {compare && (
            <>
              {series !== "clicks" && (
                <path
                  d={line(previous.map((r) => r.visits))}
                  stroke="#9cad9e"
                  strokeWidth="1.5"
                  fill="none"
                  strokeDasharray="5 5"
                />
              )}
              {series !== "visits" && (
                <path
                  d={line(previous.map((r) => r.clicks))}
                  stroke="#95aeb6"
                  strokeWidth="1.5"
                  fill="none"
                  strokeDasharray="5 5"
                />
              )}
            </>
          )}
          <line
            x1={x(index)}
            x2={x(index)}
            y1={top}
            y2={height - bottom}
            stroke="#42be87"
            strokeOpacity=".25"
            strokeWidth="20"
          />
          {series !== "clicks" && (
            <circle
              cx={x(index)}
              cy={y(row.visits)}
              r="4"
              fill="#39c878"
              stroke="white"
              strokeWidth="2"
            />
          )}
          {series !== "visits" && (
            <circle
              cx={x(index)}
              cy={y(row.clicks)}
              r="4"
              fill="#4faaa0"
              stroke="white"
              strokeWidth="2"
            />
          )}
          <text x={left} y={height - 8} fill="#84908b" fontSize="11">
            {formatDate(rows[0].date)}
          </text>
          <text
            x={width - right}
            y={height - 8}
            textAnchor="end"
            fill="#84908b"
            fontSize="11"
          >
            {formatDate(rows.at(-1)!.date)}
          </text>
        </svg>
        <div className="ad-chart-tooltip">
          <strong>{formatDate(row.date)} · Demo</strong>
          <span>
            <i />
            {row.visits} visits <b>{row.clicks} clicks</b>
          </span>
          {compare && (
            <small>
              Previous: {previous[index].visits} visits ·{" "}
              {previous[index].clicks} clicks
            </small>
          )}
        </div>
      </div>
      <div className="ad-chart-access">
        <label>
          Inspect day{" "}
          <input
            type="range"
            aria-label="Inspect chart day"
            min={0}
            max={days - 1}
            value={index}
            onChange={(event) => setActive(Number(event.target.value))}
          />
        </label>
        <span>{days} days · ending Oct 10, 2026</span>
      </div>
    </Panel>
  );
}

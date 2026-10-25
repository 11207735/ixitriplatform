"use client";
import { useId, useState } from "react";
import { partnerTraffic } from "../fixtures";
import { PartnerPanel } from "@/features/partners/components/primitives";
export function GuidePerformanceChart() {
  const [days, setDays] = useState(30);
  const [active, setActive] = useState(0);
  const rows = partnerTraffic.slice(-days);
  const index = Math.min(active, rows.length - 1);
  const current = rows[index];
  const id = useId().replaceAll(":", "");
  const w = 760,
    h = 250,
    left = 35,
    right = 15,
    top = 18,
    bottom = 35;
  const x = (i: number) => left + (i * (w - left - right)) / (days - 1),
    y = (v: number) => top + (1 - v / 50) * (h - top - bottom);
  const line = (key: "visits" | "clicks") =>
    rows.map((r, i) => `${i ? "L" : "M"}${x(i)},${y(r[key])}`).join(" ");
  return (
    <PartnerPanel
      title="The connections you’re making"
      description="Sample daily visits and clicks · sales require independent verification"
      actions={
        <div className="pk-chart-ranges" aria-label="Performance range">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              className={days === d ? "active" : ""}
              aria-pressed={days === d}
              onClick={() => setDays(d)}
            >
              {d} days
            </button>
          ))}
        </div>
      }
    >
      <div className="pk-chart-legend">
        <span>
          <i /> Referral visits
        </span>
        <span>
          <i /> Etsy outbound clicks
        </span>
        <small>DEMO · ends Oct 10, 2026</small>
      </div>
      <div className="pk-chart-wrap">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          role="img"
          aria-label="Demo guide referral visits and Etsy outbound clicks"
          onPointerMove={(e) => {
            const bounds = e.currentTarget.getBoundingClientRect();
            const pos = ((e.clientX - bounds.left) / bounds.width) * w;
            setActive(
              Math.max(
                0,
                Math.min(
                  days - 1,
                  Math.round(((pos - left) / (w - left - right)) * (days - 1)),
                ),
              ),
            );
          }}
        >
          <defs>
            <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#55bd8e" stopOpacity=".23" />
              <stop offset="100%" stopColor="#55bd8e" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0, 10, 20, 30, 40, 50].map((n) => (
            <g key={n}>
              <line
                x1={left}
                x2={w - right}
                y1={y(n)}
                y2={y(n)}
                stroke="#eaf0eb"
                strokeDasharray="3 5"
              />
              <text
                x={left - 8}
                y={y(n) + 4}
                fill="#75877b"
                fontSize="11"
                textAnchor="end"
              >
                {n}
              </text>
            </g>
          ))}
          <path
            d={`${line("visits")} L${x(days - 1)},${h - bottom} L${left},${h - bottom} Z`}
            fill={`url(#${id})`}
          />
          <path
            d={line("visits")}
            stroke="#49b785"
            strokeWidth="2.5"
            fill="none"
          />
          <path
            d={line("clicks")}
            stroke="#388c8c"
            strokeWidth="2"
            fill="none"
          />
          <line
            x1={x(index)}
            x2={x(index)}
            y1={top}
            y2={h - bottom}
            stroke="#b8dfcb"
            strokeWidth="10"
            strokeOpacity=".4"
          />
          <circle
            cx={x(index)}
            cy={y(current.visits)}
            r="4"
            fill="#49b785"
            stroke="#fff"
            strokeWidth="2"
          />
          <circle
            cx={x(index)}
            cy={y(current.clicks)}
            r="4"
            fill="#388c8c"
            stroke="#fff"
            strokeWidth="2"
          />
          <text x={left} y={h - 8} fill="#75877b" fontSize="11">
            {rows[0].date.slice(5)}
          </text>
          <text
            x={w - right}
            y={h - 8}
            fill="#75877b"
            fontSize="11"
            textAnchor="end"
          >
            {rows.at(-1)!.date.slice(5)}
          </text>
        </svg>
        <div className="pk-chart-tooltip">
          <strong>{current.date}</strong>
          <span>
            {current.visits} visits · {current.clicks} clicks · Demo
          </span>
        </div>
      </div>
      <div className="pk-chart-inspect">
        <label>
          Inspect day
          <input
            type="range"
            aria-label="Inspect guide chart day"
            min={0}
            max={days - 1}
            value={index}
            onChange={(e) => setActive(Number(e.target.value))}
          />
        </label>
        <p>Recent-period pattern; KPI cards show lifetime demo activity.</p>
      </div>
    </PartnerPanel>
  );
}

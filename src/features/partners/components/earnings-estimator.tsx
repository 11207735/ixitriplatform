"use client";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { formatMoney } from "@/lib/format";
export function EarningsEstimator() {
  const [sales, setSales] = useState(30);
  const [commission, setCommission] = useState(3);
  return (
    <div className="pk-estimator">
      <div>
        <p className="pk-eyebrow">A LITTLE POSSIBILITY</p>
        <h2>
          Picture the potential.
          <br />
          <em>Keep it realistic.</em>
        </h2>
        <p>
          Explore hypothetical eligible, verified sales. Commission varies by
          product; actual earnings depend on reconciliation, refunds and
          approval.
        </p>
      </div>
      <div className="pk-estimator-controls">
        <label>
          Eligible verified sales <strong>{sales}</strong>
          <input
            type="range"
            aria-label="Hypothetical verified sales"
            min={0}
            max={100}
            value={sales}
            onChange={(e) => setSales(Number(e.target.value))}
          />
        </label>
        <label>
          Commission per eligible sale
          <select
            aria-label="Hypothetical commission per sale"
            value={commission}
            onChange={(e) => setCommission(Number(e.target.value))}
          >
            <option value={3}>$3 per sale</option>
            <option value={5}>$5 per sale</option>
          </select>
        </label>
        <div className="pk-estimator-result" aria-live="polite">
          <span>
            {sales} × ${commission}
          </span>
          <strong>
            {formatMoney({
              amountMinor: sales * commission * 100,
              currency: "USD",
            })}
            <ArrowUpRight size={25} />
          </strong>
          <small>
            Illustration only · not guaranteed or withdrawable earnings
          </small>
        </div>
      </div>
    </div>
  );
}

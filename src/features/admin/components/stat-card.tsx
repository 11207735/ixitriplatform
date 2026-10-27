import { NumericValue } from "@/components/ui/numeric-value";
import { ArrowUpRight, ArrowDownRight, type LucideIcon } from "lucide-react";
export function StatCard({
  label,
  value,
  change,
  detail,
  icon: Icon,
}: {
  label: string;
  value: string;
  change?: number;
  detail: string;
  icon: LucideIcon;
}) {
  const up = (change ?? 0) >= 0;
  return (
    <article className="ad-stat-card">
      <div className="ad-stat-main">
        <div>
          <p>{label}</p>
          <div className="ad-stat-value">
            <strong>
              <NumericValue value={value} />
            </strong>
            {change !== undefined && (
              <span className={`ad-trend ${up ? "positive" : "negative"}`}>
                {up ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{" "}
                {Math.abs(change).toFixed(1)}%
              </span>
            )}
          </div>
        </div>
        <span className="ad-stat-icon">
          <Icon size={22} strokeWidth={1.7} />
        </span>
      </div>
      <div className="ad-stat-detail">
        <span>{detail}</span>
        <span aria-hidden="true">→</span>
      </div>
    </article>
  );
}

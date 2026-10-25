import type { SaleConfirmation } from "@/features/platform/sale-confirmations";
import { NumericValue } from "@/components/ui/numeric-value";
import { formatMoney } from "@/lib/format";
export function SaleDetails({ sale }: { sale: SaleConfirmation }) {
  const money = (amountMinor: number) =>
    formatMoney({ amountMinor, currency: sale.currency });
  return (
    <dl className="gd-sale-details">
      {sale.productTitle && (
        <div className="gd-sale-wide">
          <dt>Product</dt>
          <dd>{sale.productTitle}</dd>
        </div>
      )}
      <div className="gd-sale-wide">
        <dt>Promo code</dt>
        <dd>{sale.promoCode}</dd>
      </div>
      <div>
        <dt>Number of sales</dt>
        <dd>{sale.quantity}</dd>
      </div>
      <div>
        <dt>Per sale</dt>
        <dd className="gd-sale-amount">
          <NumericValue value={money(sale.unitAmountMinor)} /> {sale.currency}
        </dd>
      </div>
      <div className="gd-sale-total gd-sale-wide">
        <dt>Total confirmed earnings</dt>
        <dd className="gd-sale-amount">
          <NumericValue value={money(sale.totalAmountMinor)} /> {sale.currency}
        </dd>
      </div>
      <div className="gd-sale-wide">
        <dt>Confirmed</dt>
        <dd>
          <time dateTime={sale.confirmedAt}>
            {new Date(sale.confirmedAt).toLocaleString("en", {
              timeZone: "Africa/Casablanca",
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </time>{" "}
          <span className="gd-sale-timezone">(Casablanca)</span>
        </dd>
      </div>
      {sale.reference && (
        <div className="gd-sale-wide">
          <dt>Order reference</dt>
          <dd>{sale.reference}</dd>
        </div>
      )}
      {sale.note && (
        <div className="gd-sale-note gd-sale-wide">
          <dt>Admin note</dt>
          <dd>{sale.note}</dd>
        </div>
      )}
    </dl>
  );
}

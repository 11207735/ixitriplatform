import type { SaleConfirmation } from "./sale-confirmations";
import { businessDate } from "./payout-schedule";

export function confirmationTotals(sales: SaleConfirmation[]) {
  return [...new Set(sales.map((sale) => sale.currency))].map((currency) => ({
    currency,
    amountMinor: sales
      .filter((sale) => sale.currency === currency)
      .reduce((sum, sale) => sum + sale.totalAmountMinor, 0),
  }));
}

export function guideProgress(
  sales: SaleConfirmation[],
  guideId: string,
  month = businessDate().slice(0, 7),
) {
  const records = sales.filter(
    (sale) =>
      sale.guideId === guideId &&
      businessDate(new Date(sale.confirmedAt)).startsWith(month),
  );
  const first = new Date(`${month}-01T12:00:00Z`);
  const end = new Date(first);
  end.setUTCMonth(end.getUTCMonth() + 1);
  end.setUTCDate(0);
  const weeks: {
    start: string;
    end: string;
    sales: number;
    earnings: ReturnType<typeof confirmationTotals>;
  }[] = [];
  for (let date = new Date(first); date <= end;) {
    const start = date.toISOString().slice(0, 10);
    const weekEnd = new Date(date);
    weekEnd.setUTCDate(weekEnd.getUTCDate() + ((7 - weekEnd.getUTCDay()) % 7));
    if (weekEnd > end) weekEnd.setTime(end.getTime());
    const last = weekEnd.toISOString().slice(0, 10);
    const entries = records.filter((sale) => {
      const day = businessDate(new Date(sale.confirmedAt));
      return day >= start && day <= last;
    });
    weeks.push({
      start,
      end: last,
      sales: entries.reduce((sum, sale) => sum + sale.quantity, 0),
      earnings: confirmationTotals(entries),
    });
    date = new Date(weekEnd);
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return {
    month,
    records,
    sales: records.reduce((sum, sale) => sum + sale.quantity, 0),
    earnings: confirmationTotals(records),
    weeks,
  };
}

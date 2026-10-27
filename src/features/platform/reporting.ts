import type { PlatformState } from "./store";
import type { SaleConfirmation } from "./sale-confirmations";
import { businessDate } from "./payout-schedule";
import { guideBalances, guideWalletCurrencies } from "./transfers";
import { formatMoney } from "@/lib/format";

export function periodSales(
  state: PlatformState,
  days: number,
  now = new Date(),
) {
  const end = businessDate(now);
  const start = new Date(`${end}T12:00:00Z`);
  start.setUTCDate(start.getUTCDate() - days + 1);
  const first = start.toISOString().slice(0, 10);
  return (state.saleConfirmations ?? []).filter((sale) => {
    const day = businessDate(new Date(sale.confirmedAt));
    return day >= first && day <= end;
  });
}

export function dailySales(sales: SaleConfirmation[]) {
  const rows = new Map<
    string,
    {
      id: string;
      date: string;
      currency: string;
      sales: number;
      commissionMinor: number;
    }
  >();
  for (const sale of sales) {
    const date = businessDate(new Date(sale.confirmedAt));
    const id = `${date}-${sale.currency}`;
    const row = rows.get(id) ?? {
      id,
      date,
      currency: sale.currency,
      sales: 0,
      commissionMinor: 0,
    };
    row.sales += sale.quantity;
    row.commissionMinor += sale.totalAmountMinor;
    rows.set(id, row);
  }
  return [...rows.values()].sort((a, b) => a.id.localeCompare(b.id));
}

export function walletTotals(
  state: PlatformState,
  field: "pending" | "available",
) {
  const totals = new Map<string, number>();
  for (const guide of state.guides) {
    for (const currency of guideWalletCurrencies(
      guide,
      state.saleConfirmations,
    )) {
      const balance = guideBalances(
        guide,
        state.transfers,
        state.saleConfirmations,
        currency,
      );
      totals.set(currency, (totals.get(currency) ?? 0) + balance[field]);
    }
  }
  return [...totals].map(([currency, amountMinor]) => ({
    currency,
    amountMinor,
  }));
}

export function moneyTotals(
  amounts: { currency: string; amountMinor: number }[],
) {
  return (
    amounts.map((amount) => formatMoney(amount)).join(" · ") ||
    formatMoney({ currency: "USD", amountMinor: 0 })
  );
}

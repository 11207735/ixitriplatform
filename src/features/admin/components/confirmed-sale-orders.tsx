"use client";
import Link from "next/link";
import { usePlatform } from "@/features/platform/store";
import { businessDate } from "@/features/platform/payout-schedule";
import { formatMoney } from "@/lib/format";
import { Panel } from "./primitives";
import { DataTable } from "./data-table";

export function ConfirmedSaleOrders({ guideId }: { guideId?: string }) {
  const state = usePlatform();
  return (
    <Panel
      title="Admin confirmed orders"
      subtitle="Confirmed sales and their recorded product commissions."
    >
      <DataTable
        preview={false}
        label="Admin confirmed orders"
        emptyTitle="No orders yet"
        emptyDescription="Confirmed sales will appear here once recorded by Admin."
        rows={(state.saleConfirmations ?? [])
          .filter((sale) => !guideId || sale.guideId === guideId)
          .toSorted((a, b) => b.confirmedAt.localeCompare(a.confirmedAt))}
        columns={[
          {
            key: "reference",
            label: "Order reference",
            render: (sale) => sale.reference || sale.id,
          },
          {
            key: "product",
            label: "Product",
            render: (sale) => sale.productTitle ?? "Manual sale",
          },
          {
            key: "guide",
            label: "Guide / promo code",
            render: (sale) => (
              <span>
                {state.guides.find((guide) => guide.id === sale.guideId)?.name}
                <small className="ad-cell-sub">{sale.promoCode}</small>
              </span>
            ),
          },
          {
            key: "quantity",
            label: "Confirmed sales",
            render: (sale) => sale.quantity,
          },
          {
            key: "earnings",
            label: "Guide earnings",
            render: (sale) =>
              formatMoney({
                amountMinor: sale.totalAmountMinor,
                currency: sale.currency,
              }),
          },
          {
            key: "date",
            label: "Date",
            render: (sale) => businessDate(new Date(sale.confirmedAt)),
          },
          {
            key: "history",
            label: "History",
            render: (sale) => (
              <Link
                className="ad-button ad-small-button"
                href={`/admin/confirm-sales?code=${encodeURIComponent(sale.promoCode)}`}
              >
                View confirmation
              </Link>
            ),
          },
        ]}
      />
    </Panel>
  );
}

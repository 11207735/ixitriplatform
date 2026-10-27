"use client";
import { useState } from "react";
import { useAdmin } from "../admin-context";
import type { AdminProduct } from "../types";
import { DataTable } from "../components/data-table";
import { SectionIntro, Panel } from "../components/primitives";
import { ProductCommissionForm } from "../components/product-commission-form";
import { ConfirmedSaleOrders } from "../components/confirmed-sale-orders";
import { NumericValue } from "@/components/ui/numeric-value";
import { formatMoney } from "@/lib/format";

export function FinancialView() {
  const { products } = useAdmin();
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  return (
    <>
      <SectionIntro
        title="Product commissions"
        description="Set each product’s commission and review earnings from confirmed sales."
      />
      <Panel
        title="Fixed commissions by product"
        subtitle="Changes apply to future sales. Existing confirmations keep their recorded commission."
      >
        <DataTable
          preview={false}
          label="Product commission policies"
          emptyTitle="No products yet"
          emptyDescription="Add products to configure their commissions."
          rows={products}
          columns={[
            {
              key: "product",
              label: "Product",
              render: (product) => product.title,
            },
            {
              key: "price",
              label: "Etsy Price",
              render: (product) =>
                formatMoney(product.etsyPrice ?? product.price),
            },
            {
              key: "commission",
              label: "Commission per sale",
              render: (product) => (
                <NumericValue value={formatMoney(product.commission)} />
              ),
            },
            {
              key: "edit",
              label: "Manage",
              render: (product) => (
                <button
                  className="ad-button ad-small-button"
                  onClick={() => setEditing(product)}
                >
                  Set commission
                  <span className="sr-only"> for {product.title}</span>
                </button>
              ),
            },
          ]}
        />
      </Panel>
      <ConfirmedSaleOrders />
      {editing && (
        <ProductCommissionForm
          product={editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

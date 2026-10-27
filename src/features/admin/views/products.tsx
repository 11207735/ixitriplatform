"use client";
import { useState } from "react";
import { Plus, Pencil, Eye, Trash2 } from "lucide-react";
import { useAdmin } from "../admin-context";
import type { AdminProduct } from "../types";
import { DataTable } from "../components/data-table";
import {
  BackendNotice,
  SectionIntro,
  Panel,
  SearchToolbar,
  StatusBadge,
  Modal,
  DetailGrid,
  ConfirmationDialog,
} from "../components/primitives";
import { ProductForm } from "../components/product-form";
import { ProductCommissionForm } from "../components/product-commission-form";
import { ProductCover } from "../components/product-cover";
import { formatMoney } from "@/lib/format";
export function ProductsView() {
  const { products, saveProduct, deleteProduct } = useAdmin();
  const [query, setQuery] = useState("");
  const [productType, setProductType] = useState("all");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("newest");
  const [form, setForm] = useState<AdminProduct | "new" | null>(null);
  const [detail, setDetail] = useState<AdminProduct | null>(null);
  const [commissionProduct, setCommissionProduct] =
    useState<AdminProduct | null>(null);
  const [deleting, setDeleting] = useState<AdminProduct | null>(null);
  const rows = products
    .filter(
      (p) =>
        `${p.title} ${p.id} ${p.description}`
          .toLowerCase()
          .includes(query.toLowerCase()) &&
        (status === "all" || p.status === status) &&
        (productType === "all" || p.productType === productType),
    )
    .toSorted((a, b) =>
      sort === "price"
        ? a.price.currency.localeCompare(b.price.currency) ||
          a.price.amountMinor - b.price.amountMinor
        : sort === "newest"
          ? b.createdAt.localeCompare(a.createdAt) ||
            a.title.localeCompare(b.title)
          : a.title.localeCompare(b.title),
    );
  return (
    <>
      <SectionIntro
        title="Your digital & physical collection"
        description="Manage saved products, Etsy destinations and commission policies."
        actions={
          <button
            className="ad-button ad-primary"
            onClick={() => setForm("new")}
          >
            <Plus size={17} /> Add product
          </button>
        }
      />
      <BackendNotice />
      <Panel>
        <SearchToolbar
          value={query}
          onChange={setQuery}
          placeholder="Search products or IDs"
        >
          <select
            aria-label="Filter product type"
            value={productType}
            onChange={(e) => setProductType(e.target.value)}
          >
            <option value="all">All product types</option>
            <option value="digital">Digital Download</option>
            <option value="physical">Physical Item</option>
          </select>
          <select
            aria-label="Filter product status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="newest">Newest first</option>
            <option value="title">Title A–Z</option>
            <option value="price">Currency, then price ↑</option>
          </select>
        </SearchToolbar>
        <DataTable
          label="Digital and physical products"
          emptyTitle="No products yet"
          emptyDescription="Add a product to start building the catalog."
          rows={rows}
          columns={[
            {
              key: "product",
              label: "Product",
              render: (p) => (
                <div className="ad-product-cell">
                  <ProductCover
                    cover={p.cover}
                    title={p.title}
                    image={p.image}
                  />
                  <span>
                    <strong>{p.title}</strong>
                    <small>
                      {p.id} ·{" "}
                      {p.productType === "physical"
                        ? "Physical Item"
                        : "Digital Download"}{" "}
                      ·{" "}
                      {p.languages.length
                        ? p.languages.join(" / ")
                        : "Language-independent"}
                    </small>
                  </span>
                </div>
              ),
            },
            {
              key: "price",
              label: "Display price",
              render: (p) => (
                <span>
                  {formatMoney(p.price)}
                  <small className="ad-cell-sub">
                    Promo:{" "}
                    {p.promotionalPrice ? formatMoney(p.promotionalPrice) : "—"}
                  </small>
                </span>
              ),
            },
            {
              key: "etsyPrice",
              label: "Etsy Price",
              render: (p) => formatMoney(p.etsyPrice ?? p.price),
            },
            {
              key: "commission",
              label: "Fixed Commission Amount",
              render: (p) => (
                <span>
                  {formatMoney(p.commission)}
                  <button
                    className="ad-button ad-small-button"
                    onClick={() => setCommissionProduct(p)}
                    aria-label={`Set commission for ${p.title}`}
                  >
                    Set commission
                  </button>
                </span>
              ),
            },
            {
              key: "status",
              label: "Status",
              render: (p) => (
                <button
                  className="ad-status-toggle"
                  onClick={() =>
                    saveProduct({
                      ...p,
                      status: p.status === "active" ? "inactive" : "active",
                    })
                  }
                  aria-label={`${p.status === "active" ? "Deactivate" : "Activate"} ${p.title}`}
                >
                  <StatusBadge status={p.status} />
                </button>
              ),
            },
            {
              key: "actions",
              label: "Actions",
              render: (p) => (
                <div className="ad-row-actions">
                  <button
                    className="ad-icon-button"
                    aria-label={`View ${p.title}`}
                    onClick={() => setDetail(p)}
                  >
                    <Eye size={16} />
                  </button>
                  <button
                    className="ad-icon-button"
                    aria-label={`Edit ${p.title}`}
                    onClick={() => setForm(p)}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className="ad-icon-button ad-destructive-icon"
                    aria-label={`Delete ${p.title}`}
                    onClick={() => setDeleting(p)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ),
            },
          ]}
        />
      </Panel>
      {commissionProduct && (
        <ProductCommissionForm
          product={commissionProduct}
          onClose={() => setCommissionProduct(null)}
        />
      )}
      {form && (
        <ProductForm
          product={form === "new" ? null : form}
          onClose={() => setForm(null)}
        />
      )}{" "}
      {detail && (
        <Modal title="Product details" onClose={() => setDetail(null)}>
          <div className="ad-product-detail">
            <ProductCover
              cover={detail.cover}
              title={detail.title}
              image={detail.image}
              large
            />
            <div>
              <h3>{detail.title}</h3>
              <p className="ad-muted">{detail.description}</p>
              <StatusBadge status={detail.status} />
            </div>
          </div>
          <DetailGrid
            items={[
              ["Product ID", detail.id],
              [
                "Product type",
                detail.productType === "physical"
                  ? "Physical Item"
                  : "Digital Download",
              ],
              ["Category", detail.category],
              ["Created", detail.createdAt],
              ["Updated", detail.updatedAt],
              ["Normal display price", formatMoney(detail.price)],
              [
                "Promotional price",
                detail.promotionalPrice
                  ? formatMoney(detail.promotionalPrice)
                  : "Not configured",
              ],
              ["Commission / verified line", formatMoney(detail.commission)],
              [
                "Languages",
                detail.languages.length
                  ? detail.languages.join(" / ")
                  : "Language-independent",
              ],
              ["Etsy listing ID", detail.etsyListingId || "Not configured"],
              [
                "Etsy URL",
                <span className="ad-break" key="url">
                  {detail.etsyUrl}
                </span>,
              ],
            ]}
          />
          <BackendNotice>
            Purchases are enabled only for approved Etsy listing destinations.
          </BackendNotice>
          <button
            className="ad-button ad-primary"
            onClick={() => {
              setForm(detail);
              setDetail(null);
            }}
          >
            Edit product
          </button>
        </Modal>
      )}
      {deleting && (
        <ConfirmationDialog
          title="Delete this product?"
          description={`“${deleting.title}” will be removed from the shared catalog. Historical sale and transfer records are preserved.`}
          onClose={() => setDeleting(null)}
          onConfirm={() => {
            deleteProduct(deleting.id);
            setDeleting(null);
          }}
        />
      )}
    </>
  );
}

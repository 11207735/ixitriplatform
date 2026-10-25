"use client";
import { usePlatform } from "@/features/platform/store";
import { getShopProducts } from "@/features/platform/shop-catalog";
import { useState } from "react";
import { ProductImage } from "@/features/products/product-image";
import { isVisibleInLanguage } from "@/features/storefront/rules";
import Link from "next/link";
import { Search, Copy, ArrowUpRight, BookOpen } from "lucide-react";
import { getGuideSharingPath } from "../store-links";
import { catalogCategories } from "@/features/products/catalog";
import type { GuideProductCatalogItem } from "../types";
import { formatMoney } from "@/lib/format";
import {
  PartnerBadge,
  PartnerDialog,
  DemoNotice,
} from "@/features/partners/components/primitives";
export function GuideCatalog() {
  const platform = usePlatform();
  const guide =
    platform.guides.find((item) => item.id === platform.selectedGuide) ??
    platform.guides[0];
  const storePath =
    guide.status === "approved" ? getGuideSharingPath(guide) : null;
  const guideCatalog: GuideProductCatalogItem[] = getShopProducts(
    platform,
    guide.id,
  ).map((product) => ({ product, couponStatus: "unverified" }));
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [language, setLanguage] = useState("all");
  const [selected, setSelected] = useState<GuideProductCatalogItem | null>(
    null,
  );
  const [message, setMessage] = useState("");
  const rows = guideCatalog.filter(
    ({ product: p }) =>
      `${p.title} ${p.description}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (category === "all" || p.category === category) &&
      (language === "all" ||
        isVisibleInLanguage(p, language.toLowerCase() as "en" | "fr" | "es")),
  );
  async function copy(id: string) {
    if (!storePath) return;
    const url = new URL(storePath, window.location.origin);
    url.searchParams.set(
      platform.products.find((product) => product.id === id)?.localOnly
        ? "previewProduct"
        : "product",
      id,
    );
    try {
      await navigator.clipboard.writeText(url.href);
      setMessage(
        "Sample product referral link copied. It opens IXITRI, never Etsy directly.",
      );
    } catch {
      setMessage(`Copy manually: ${url.href}`);
    }
  }
  return (
    <section className="gd-subpage">
      <div className="pk-page-intro">
        <p className="pk-eyebrow">THE PARTNER COLLECTION</p>
        <h1>Product catalog</h1>
        <p>
          Shared admin catalog definitions. All prices, language tags and
          commissions are illustrative.
        </p>
      </div>
      <div className="pk-catalog-toolbar">
        <label className="pk-search">
          <Search size={18} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search guide products"
            placeholder="Find a travel memory…"
          />
        </label>
        <select
          aria-label="Filter product category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="all">All collections</option>
          {catalogCategories.map((cat) => (
            <option key={cat}>{cat}</option>
          ))}
        </select>
        <select
          aria-label="Filter product language"
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
        >
          <option value="all">All languages</option>
          {["EN", "FR", "ES"].map((lang) => (
            <option key={lang}>{lang}</option>
          ))}
        </select>
      </div>
      {message && (
        <div className="pk-action-feedback" role="status">
          {message}
        </div>
      )}
      <div className="pk-catalog-grid">
        {rows.map((item) => {
          const { product: p } = item;
          return (
            <article className="pk-catalog-card" key={p.id}>
              <div className={`pk-catalog-art pk-art-${p.cover}`}>
                <span>{p.category}</span>
                <ProductImage image={p.image} width={140} height={175} />
                <small>DIGITAL TRAVEL MEMORIES / IXITRI</small>
              </div>
              <div className="pk-catalog-content">
                <div className="pk-catalog-tags">
                  <span>
                    {p.languages.length
                      ? p.languages.join(" / ")
                      : "Language-independent"}
                  </span>
                  <PartnerBadge status={p.status} />
                  <span className="pk-product-type">
                    {p.productType === "physical"
                      ? "Physical Item"
                      : "Digital Download"}
                  </span>
                </div>
                <h3>{p.title}</h3>
                <p>{p.description}</p>
                <dl className="pk-catalog-prices">
                  <div>
                    <dt>Etsy displayed price · demo</dt>
                    <dd>{formatMoney(p.price)}</dd>
                  </div>
                  <div>
                    <dt>Promo reference · if configured</dt>
                    <dd>
                      {p.promotionalPrice
                        ? formatMoney(p.promotionalPrice)
                        : "—"}
                    </dd>
                  </div>
                </dl>
                <div className="pk-commission-note">
                  <span>Your commission</span>
                  <strong>
                    {formatMoney(p.commission)}
                    <small>/ eligible verified line</small>
                  </strong>
                </div>
                <p className="pk-coupon-note">
                  Coupon unverified · no discount promised
                </p>
                <div className="pk-catalog-actions">
                  <button
                    className="pk-button pk-primary"
                    onClick={() => setSelected(item)}
                  >
                    View Product <ArrowUpRight size={16} />
                  </button>
                  <button
                    className="pk-button pk-secondary"
                    disabled={p.status !== "active" || !storePath}
                    onClick={() => copy(p.id)}
                  >
                    <Copy size={15} /> Copy Referral Link
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {!rows.length && (
        <div className="pk-empty">
          <BookOpen size={32} />
          <h3>No memories match yet.</h3>
          <p>Try another collection, language or search.</p>
          <button
            className="pk-button pk-secondary"
            onClick={() => {
              setQuery("");
              setCategory("all");
              setLanguage("all");
            }}
          >
            Reset filters
          </button>
        </div>
      )}
      <DemoNotice>
        Display prices do not change Etsy checkout. Promo references apply only
        when the equivalent coupon is verified on Etsy. Inactive sample products
        cannot be shared. Admin catalog edits are saved in this browser and
        appear here. Public product pages retain the sample catalog.
      </DemoNotice>
      {selected && (
        <PartnerDialog
          title={selected.product.title}
          onClose={() => setSelected(null)}
        >
          <div className="pk-catalog-detail">
            <ProductImage
              image={selected.product.image}
              width={120}
              height={150}
            />
            <div>
              <PartnerBadge status={selected.product.status} />
              <p>{selected.product.description}</p>
              <span>
                {selected.product.languages.length
                  ? selected.product.languages.join(" / ")
                  : "Language-independent"}{" "}
                · {selected.product.category}
              </span>
            </div>
          </div>
          <dl className="pk-details">
            <div>
              <dt>Product ID</dt>
              <dd>{selected.product.id}</dd>
            </div>
            <div>
              <dt>Guide commission</dt>
              <dd>
                {formatMoney(selected.product.commission)} / eligible line
              </dd>
            </div>
            <div>
              <dt>Normal display price</dt>
              <dd>{formatMoney(selected.product.price)}</dd>
            </div>
            <div>
              <dt>Promo display reference</dt>
              <dd>
                {selected.product.promotionalPrice
                  ? formatMoney(selected.product.promotionalPrice)
                  : "Not configured"}
              </dd>
            </div>
            <div>
              <dt>Promotional availability</dt>
              <dd>Unverified on Etsy</dd>
            </div>
            <div>
              <dt>Sample Etsy listing identifier</dt>
              <dd>{selected.product.etsyListingId}</dd>
            </div>
          </dl>
          <DemoNotice>
            No live Etsy listing or active coupon has been verified. Purchases
            will happen exclusively on Etsy.
          </DemoNotice>
          {selected.product.status === "active" && storePath && (
            <Link
              className="pk-button pk-primary"
              href={`${storePath}?${selected.product.localOnly ? "previewProduct" : "product"}=${selected.product.id}`}
            >
              Open IXITRI product referral preview <ArrowUpRight size={16} />
            </Link>
          )}
        </PartnerDialog>
      )}
    </section>
  );
}

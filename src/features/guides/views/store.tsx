"use client";
import { useState } from "react";
import Link from "next/link";
import {
  Store,
  ArrowUpRight,
  ExternalLink,
  ScanLine,
  MousePointer2,
  BadgeCheck,
  TrendingUp,
  Wallet,
  Copy,
  Share2,
  ShieldCheck,
  Globe2,
} from "lucide-react";
import type { AdminGuide, AdminProduct } from "@/features/admin/types";
import { usePlatform } from "@/features/platform/store";
import { getGuideStoreProducts } from "@/features/platform/shop-catalog";
import { getGuideSharingPath } from "../store-links";
import { isVisibleInLanguage } from "@/features/storefront/rules";
import { ProductImage } from "@/features/products/product-image";
import { formatMoney } from "@/lib/format";
import {
  PartnerPanel,
  PartnerBadge,
  DemoNotice,
} from "@/features/partners/components/primitives";
import { QrTools } from "../components/qr-tools";
function StorePerformanceCards({ guide }: { guide: AdminGuide }) {
  const clickRate = guide.visits
    ? `${((100 * guide.clicks) / guide.visits).toFixed(1)}%`
    : "—";
  return (
    <div className="pk-guide-metrics">
      {[
        {
          label: "Total store visits",
          value: guide.visits.toLocaleString("en"),
          caption: "Sample QR / storefront visits",
          icon: ScanLine,
        },
        {
          label: "Etsy outbound clicks",
          value: guide.clicks.toLocaleString("en"),
          caption: "Demo history · tracking unavailable",
          icon: MousePointer2,
        },
        {
          label: "Verified Etsy sales",
          value: String(guide.sales),
          caption: "Synthetic reconciled sales",
          icon: BadgeCheck,
        },
        {
          label: "Click-through rate",
          value: clickRate,
          caption: "Clicks ÷ visits · not sales",
          icon: TrendingUp,
        },
        {
          label: "Verified commission earnings",
          value: formatMoney(guide.lifetime),
          caption: `Illustrative lifetime gross · ${guide.lifetime.currency}`,
          icon: Wallet,
        },
      ].map((item) => (
        <article className="pk-metric-card" key={item.label}>
          <span>
            <item.icon size={20} />
            <small>DEMO</small>
          </span>
          <p>{item.label}</p>
          <strong>{item.value}</strong>
          <small>{item.caption}</small>
        </article>
      ))}
    </div>
  );
}
function StoreCatalogPreview({
  storePath,
  products,
  guide,
}: {
  storePath: string;
  products: { product: AdminProduct }[];
  guide: AdminGuide;
}) {
  const language = guide.language.toLowerCase();
  const [message, setMessage] = useState("");
  async function action(productId: string, share = false) {
    const url = new URL(storePath, window.location.origin);
    url.searchParams.set(
      products.find(({ product }) => product.id === productId)?.product
        .localOnly
        ? "previewProduct"
        : "product",
      productId,
    );
    url.searchParams.set("lang", language);
    try {
      if (share && navigator.share) {
        await navigator.share({
          title: "IXITRI sample store product",
          text: "Sample product · Etsy coupon unverified",
          url: url.href,
        });
        setMessage("Sample product link shared.");
      } else {
        await navigator.clipboard.writeText(url.href);
        setMessage("Product store link copied.");
      }
    } catch (error) {
      setMessage(
        error instanceof Error && error.name === "AbortError"
          ? "Sharing canceled."
          : `Copy manually: ${url.href}`,
      );
    }
  }
  return (
    <PartnerPanel
      title="Your visible store collection"
      description={`Read-only central catalog · default customer language ${guide.language} · neutral physical items remain visible`}
      actions={<PartnerBadge status="demo" />}
    >
      <div className="pk-store-catalog">
        {products.map(({ product }) => (
          <article key={product.id}>
            <div className="pk-store-product-photo">
              <ProductImage image={product.image} width={110} height={110} />
            </div>
            <div>
              <span className="pk-product-type">
                {product.productType === "physical"
                  ? "Physical Item"
                  : "Digital Download"}
              </span>
              <h3>{product.title}</h3>
              <p>
                {formatMoney(product.price)} display ·{" "}
                {formatMoney(product.commission)} / eligible verified line
              </p>
              <span className="pk-store-product-languages">
                {product.languages.length
                  ? product.languages.join(" / ")
                  : "Language-independent"}
              </span>
              <div className="pk-store-product-actions">
                <Link
                  href={`${storePath}?${product.localOnly ? "previewProduct" : "product"}=${product.id}&lang=${language}`}
                  aria-label={`Preview ${product.title} as tourist`}
                >
                  <ExternalLink size={15} />
                  View
                </Link>
                <button
                  onClick={() => action(product.id)}
                  aria-label={`Copy store link for ${product.title}`}
                >
                  <Copy size={15} />
                  Copy
                </button>
                <button
                  onClick={() => action(product.id, true)}
                  aria-label={`Share ${product.title}`}
                >
                  <Share2 size={15} />
                  Share
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {message && (
        <p className="pk-action-feedback" role="status">
          {message}
        </p>
      )}
      <div className="pk-table-footnote">
        All approved stores read the same active catalog source. Preview
        synchronization includes Admin edits in this browser’s shop preview.
        Publishing across devices requires a backend. Guides cannot change
        listings, prices or commissions.
      </div>
    </PartnerPanel>
  );
}
export function GuideStoreOverview() {
  const state = usePlatform();
  const guide =
    state.guides.find((item) => item.id === state.selectedGuide) ??
    state.guides[0];
  const name = guide.name.replace(/\s*· Demo$/, "");
  const language = guide.language.toLowerCase() as "en" | "fr" | "es";
  const products = getGuideStoreProducts(state, guide.id)
    .filter(
      (product) =>
        product.status === "active" && isVisibleInLanguage(product, language),
    )
    .map((product) => ({ product }));
  const storePath =
    guide.status === "approved" ? getGuideSharingPath(guide) : null;
  return (
    <section className="gd-subpage">
      <div className="pk-page-intro pk-store-intro">
        <div>
          <p className="pk-eyebrow">YOUR PERSONAL MOROCCAN STORE</p>
          <h1>Store &amp; sharing</h1>
          <p>
            Your QR opens a personal tourist boutique with digital memories and
            artisan-inspired finds.
          </p>
        </div>
        {storePath ? (
          <Link className="pk-button pk-primary" href={storePath}>
            View My Store
            <ArrowUpRight size={18} />
          </Link>
        ) : (
          <PartnerBadge status={guide.status} />
        )}
      </div>
      {storePath ? (
        <>
          <section className="pk-store-identity">
            <span className="pk-avatar">{name[0]}</span>
            <div>
              <span>DEMO GUIDE IDENTITY</span>
              <h3>{name}’s Moroccan Store</h3>
              <p>
                {guide.city} · {guide.code}
              </p>
            </div>
            <span className="pk-store-identity-status">
              <PartnerBadge status="approved" />
              <small>Store activation · demo only</small>
            </span>
            <span className="pk-store-identity-language">
              <Globe2 size={17} /> Customer language: {guide.language}
            </span>
          </section>
          <StorePerformanceCards guide={guide} />
          <div className="pk-store-grid">
            <div>
              <QrTools
                key={guide.id}
                storeMode
                guide={{ ...guide, name }}
                storePath={storePath}
              />
              <p className="pk-trust-note">
                <ShieldCheck size={17} />
                Scans and outbound clicks never create commissions. Authentic
                Etsy order evidence establishes eligible sales.
              </p>
            </div>
            <PartnerPanel
              title="A boutique, shared in one scan"
              description="Public tourist preview · commission amounts stay in your partner space"
            >
              <div className="pk-store-mini-preview">
                <span>
                  <Store size={20} />
                  IXITRI / THE MOROCCAN COLLECTION
                </span>
                <p>
                  Bienvenue dans la boutique
                  <br />
                  marocaine d’{name}.
                </p>
                <div className="pk-store-preview-photos">
                  {products.slice(0, 3).map(({ product }) => (
                    <ProductImage
                      image={product.image}
                      width={120}
                      height={140}
                      key={product.id}
                    />
                  ))}
                </div>
                <code>{guide.code}</code>
                <small>Coupon unverified · no discount promised</small>
              </div>
              <div className="pk-store-preview-actions">
                <Link href={storePath} className="pk-button pk-primary">
                  View My Store
                  <ArrowUpRight size={16} />
                </Link>
                <Link
                  href={`${storePath}?lang=${language}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pk-button pk-secondary"
                >
                  Preview Store as Tourist
                  <ExternalLink size={16} />
                </Link>
              </div>
              <DemoNotice>
                Tourist pages expose public product information only. No live
                visits, clicks or purchases are tracked.
              </DemoNotice>
            </PartnerPanel>
          </div>
          <StoreCatalogPreview
            key={guide.id}
            storePath={storePath}
            products={products}
            guide={guide}
          />
        </>
      ) : (
        <DemoNotice>
          Store activation awaits approval. No public purchase or share actions
          are enabled for this guide.
        </DemoNotice>
      )}
    </section>
  );
}

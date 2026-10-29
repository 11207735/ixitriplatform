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
import {
  isVisibleInLanguage,
  parseStoreLocale,
} from "@/features/storefront/rules";
import { ProductImage } from "@/features/products/product-image";
import { formatMoney } from "@/lib/format";
import {
  PartnerPanel,
  PartnerBadge,
  PlatformNotice,
} from "@/features/partners/components/primitives";
import { QrTools } from "../components/qr-tools";
import { useGuideMetrics } from "@/features/platform/guide-metrics";
function StorePerformanceCards({ guide }: { guide: AdminGuide }) {
  const metrics = useGuideMetrics();
  return (
    <div className="pk-guide-metrics">
      {[
        {
          label: "Total store visits",
          value: metrics?.visits.toLocaleString("en") ?? "—",
          caption: metrics
            ? "Recorded lifetime visits"
            : "No tracking data available",
          icon: ScanLine,
        },
        {
          label: "Etsy outbound clicks",
          value: metrics?.clicks.toLocaleString("en") ?? "—",
          caption: metrics
            ? "Recorded lifetime clicks"
            : "No tracking data available",
          icon: MousePointer2,
        },
        {
          label: "Admin confirmed sales",
          value: String(guide.sales),
          caption: "Recorded sales",
          icon: BadgeCheck,
        },
        {
          label: "Click-through rate",
          value: "—",
          caption: "No tracking data available",
          icon: TrendingUp,
        },
        {
          label: "Recorded commission earnings",
          value: formatMoney(guide.lifetime),
          caption: `Recorded lifetime commissions · ${guide.lifetime.currency}`,
          icon: Wallet,
        },
      ].map((item) => (
        <article className="pk-metric-card" key={item.label}>
          <span>
            <item.icon size={20} />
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
  const language = parseStoreLocale(undefined, guide.language);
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
          title: "IXITRI store product",
          text: "Etsy coupon unverified",
          url: url.href,
        });
        setMessage("Product link shared.");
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
      actions={<PartnerBadge status="approved" />}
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
                  prefetch={false}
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
  const language = parseStoreLocale(undefined, guide.language);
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
          <Link
            prefetch={false}
            className="pk-button pk-primary"
            href={storePath}
          >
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
              <span>GUIDE PARTNER</span>
              <h3>{name}’s Moroccan Store</h3>
              <p>
                {guide.city} · {guide.code}
              </p>
            </div>
            <span className="pk-store-identity-status">
              <PartnerBadge status="approved" />
              <small>Store active</small>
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
                <Link
                  prefetch={false}
                  href={storePath}
                  className="pk-button pk-primary"
                >
                  View My Store
                  <ArrowUpRight size={16} />
                </Link>
                <Link
                  prefetch={false}
                  href={`${storePath}?lang=${language}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pk-button pk-secondary"
                >
                  Preview Store as Tourist
                  <ExternalLink size={16} />
                </Link>
              </div>
              <PlatformNotice>
                Tourist pages expose public product information only. Visits and
                Etsy clicks are tracked; purchases require Admin confirmation.
              </PlatformNotice>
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
        <PlatformNotice>
          Store activation awaits approval. No public purchase or share actions
          are enabled for this guide.
        </PlatformNotice>
      )}
    </section>
  );
}

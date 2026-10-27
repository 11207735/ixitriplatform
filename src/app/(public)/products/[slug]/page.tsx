import { readPublicPlatform } from "@/features/platform/public-server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import {
  getProductBySlug,
  getPublicProducts,
  localizeProduct,
} from "@/features/products/repository";
import {
  getApprovedEtsyDestination,
  getStorefrontGuide,
  getStorefrontProducts,
} from "@/features/storefront/server";
import {
  getMarketplaceReferral,
  single,
  type MarketplaceQuery,
} from "@/features/marketplace/context";
import { DetailGallery } from "@/features/marketplace/detail-gallery";
import { MarketplaceCard } from "@/features/marketplace/card";
import { formatMoney } from "@/lib/format";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const p = getProductBySlug(
    (await params).slug,
    (await readPublicPlatform()).products,
  );
  return { title: p?.title ?? "Product not found" };
}
export default async function ProductDetail({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<MarketplaceQuery>;
}) {
  const state = await readPublicPlatform();
  const product = getProductBySlug((await params).slug, state.products);
  if (!product) notFound();
  const query = await searchParams;
  const referral = await getMarketplaceReferral(query);
  const language = single(query, "lang") ?? "en";
  const localized = localizeProduct(product, language);
  const approved = !!getApprovedEtsyDestination(product);
  const guide = referral ? await getStorefrontGuide(referral) : null;
  const promotion = guide
    ? (await getStorefrontProducts(guide)).find((p) => p.id === product.id)
        ?.promotion
    : null;
  const outboundQuery = new URLSearchParams({ lang: language });
  if (referral) outboundQuery.set("ref", referral);
  else outboundQuery.set("source", "public");
  const backQuery = new URLSearchParams({ lang: language });
  if (referral) backQuery.set("ref", referral);
  const related = getPublicProducts(state.products)
    .filter((p) => p.id !== product.id && p.productType === product.productType)
    .slice(0, 4);
  return (
    <div className="mp-detail">
      <Link href={`/products?${backQuery}`} className="mp-breadcrumb">
        <ArrowLeft size={12} style={{ display: "inline" }} /> Back to the
        collection
      </Link>
      <div className="mp-detail-grid">
        <DetailGallery
          images={product.gallery?.length ? product.gallery : [product.image]}
          physical={product.productType === "physical"}
        />
        <div className="mp-detail-info">
          <p className="mp-kicker">
            {product.productType === "digital"
              ? "DIGITAL DOWNLOAD"
              : "PHYSICAL OBJECT"}{" "}
            / IXITRI COLLECTION
          </p>
          <h1>{localized.title}</h1>
          <p>{localized.description}</p>
          <p className="mp-detail-price">
            {formatMoney(promotion?.price ?? product.price)}{" "}
            {promotion && (
              <del style={{ fontSize: 14 }}>{formatMoney(product.price)}</del>
            )}
            <small style={{ fontSize: 10, marginLeft: 12 }}>
              catalog price
            </small>
          </p>
          <dl>
            <div>
              <dt>Collection</dt>
              <dd>{product.category}</dd>
            </div>
            <div>
              <dt>Languages</dt>
              <dd>
                {product.languages.length
                  ? product.languages.join(" · ")
                  : "Language-independent object"}
              </dd>
            </div>
            <div>
              <dt>Delivery</dt>
              <dd>
                {product.productType === "digital"
                  ? "For a live digital listing, download availability and file formats are confirmed on Etsy after purchase."
                  : "Confirm materials, dimensions, production origin, and shipping on the seller’s live Etsy listing."}
              </dd>
            </div>
          </dl>
          {approved ? (
            <Link
              href={`/out/${product.id}?${outboundQuery}`}
              className="mp-button"
            >
              View on Etsy <ArrowUpRight size={17} />
            </Link>
          ) : (
            <button className="mp-button" disabled>
              View on Etsy <ArrowUpRight size={17} />
            </button>
          )}
          <p className="mp-demo-note">
            {approved
              ? "Your purchase is completed on Etsy. IXITRI does not process checkout."
              : "This product has no approved Etsy listing yet. Purchasing becomes available when an approved destination is configured."}
          </p>
          {referral && (
            <p className="mp-demo-note">
              Guide referral: {referral}.{" "}
              {promotion
                ? "Eligible verified promotion applied."
                : "No verified guide discount applies."}
            </p>
          )}
        </div>
      </div>
      <section className="mp-related">
        <p className="mp-kicker">KEEP EXPLORING</p>
        <h2>
          A few more ideas <em>to make your own.</em>
        </h2>
        <div className="mp-masonry">
          {related.map((p) => (
            <MarketplaceCard
              product={p}
              key={p.id}
              referral={referral}
              language={language}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

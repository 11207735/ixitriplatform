"use client";
import { usePlatform } from "@/features/platform/store";
import {
  getShopProducts,
  displayPrice,
} from "@/features/platform/shop-catalog";
import { useSearchParams } from "next/navigation";
import { DetailGallery } from "./detail-gallery";
import { ReferralLink as Link } from "./referral-link";
import { formatMoney } from "@/lib/format";
export function LocalProduct({ id }: { id: string }) {
  const state = usePlatform();
  const params = useSearchParams();
  const product = getShopProducts(state, "platform").find(
    (item) =>
      item.id === id && item.status === "active" && item.publicCollection,
  );
  if (!product)
    return (
      <div className="pw-collection-empty">
        <h1>Product preview unavailable.</h1>
        <p>
          This product is not visible in this browser’s platform collection.
        </p>
        <Link href="/products" className="pw-button">
          EXPLORE PRODUCTS →
        </Link>
      </div>
    );
  const price = displayPrice(product);
  return (
    <div className="mp-detail">
      <Link href="/products" className="mp-breadcrumb">
        ← Back to the collection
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
              : "PHYSICAL ITEM"}{" "}
            · LOCAL PRODUCT PREVIEW
          </p>
          <h1>{product.title}</h1>
          <p>{product.description}</p>
          <p className="mp-detail-price">
            {price !== product.price && <del>{formatMoney(product.price)}</del>}{" "}
            {formatMoney(price)}
          </p>
          <dl>
            <div>
              <dt>Collection</dt>
              <dd>{product.category}</dd>
            </div>
            <div>
              <dt>Languages</dt>
              <dd>{product.languages.join(" · ") || "Language-independent"}</dd>
            </div>
          </dl>
          <button className="mp-button" disabled>
            View on Etsy
          </button>
          <p className="mp-demo-note">
            Saved in this browser. The displayed reduction is a preview; prices
            and availability must be confirmed on an approved Etsy listing. This
            preview does not change Etsy checkout.
          </p>
          {params.get("ref") && (
            <p className="mp-demo-note">Guide referral: {params.get("ref")}</p>
          )}
        </div>
      </div>
    </div>
  );
}

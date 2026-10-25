"use client";
import { usePlatform } from "@/features/platform/store";
import { getShopProducts } from "@/features/platform/shop-catalog";
import { getPublicProducts } from "@/features/products/repository";
import { Discovery } from "./discovery";
import { BotanicalDivider } from "./botanical";
import { ProductImage } from "@/features/products/product-image";
export function LocalCollection({
  id,
  referral,
  language,
}: {
  id: string;
  referral?: string;
  language?: string;
}) {
  const state = usePlatform();
  const collection = state.collections.find(
    (item) => item.id === id && item.owner === "platform" && item.active,
  );
  if (!collection)
    return (
      <section className="pw-collection-empty">
        <h1>Collection preview unavailable.</h1>
        <p>
          This collection has not been saved in this browser, or it is hidden.
        </p>
      </section>
    );
  const products = getPublicProducts(getShopProducts(state, "platform")).filter(
    (product) => collection.productIds.includes(product.id),
  );
  return (
    <>
      <div className="pw-page-heading">
        {collection.image && (
          <ProductImage
            image={{
              src: collection.image,
              alt: collection.title,
              kind: "catalog_photo",
            }}
            width={240}
            height={160}
            className="pw-collection-cover"
          />
        )}
        <p className="pw-eyebrow">LOCAL COLLECTION PREVIEW</p>
        <h1>{collection.title}</h1>
        <BotanicalDivider />
        <p>{collection.description}</p>
      </div>
      <Discovery
        products={products}
        referral={referral}
        initial={{ lang: language }}
      />
    </>
  );
}

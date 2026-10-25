"use client";
import { usePlatform } from "@/features/platform/store";
import { getShopProducts } from "@/features/platform/shop-catalog";
import { getPublicProducts } from "@/features/products/repository";
import { productsForCategory } from "./categories";
import { Discovery } from "./discovery";
import { ReferralLink as Link } from "./referral-link";
export function PublicBrowse({
  kind = "all",
  referral,
  initial = {},
}: {
  kind?: string;
  referral?: string;
  initial?: {
    type?: string;
    category?: string;
    destination?: string;
    lang?: string;
  };
}) {
  const state = usePlatform();
  let products = getPublicProducts(getShopProducts(state, "platform"));
  if (kind === "digital" || kind === "physical")
    products = products.filter((product) => product.productType === kind);
  else if (kind !== "all") products = productsForCategory(kind, products);
  return (
    <>
      {kind === "all" && (
        <div className="pw-custom-collections">
          {state.collections
            .filter(
              (collection) =>
                collection.owner === "platform" && collection.active,
            )
            .map((collection) => (
              <Link key={collection.id} href={`/collections/${collection.id}`}>
                {collection.title} →
              </Link>
            ))}
        </div>
      )}
      {products.length || kind === "all" ? (
        <Discovery
          key={JSON.stringify(initial)}
          products={products}
          referral={referral}
          initial={initial}
        />
      ) : (
        <section className="pw-collection-empty">
          <span>✧</span>
          <h2>A collection in the making.</h2>
          <p>
            There are no published products in this collection yet. Explore the
            current designs while we prepare what comes next.
          </p>
          <Link className="pw-button" href="/products">
            EXPLORE ALL PRODUCTS →
          </Link>
        </section>
      )}
    </>
  );
}

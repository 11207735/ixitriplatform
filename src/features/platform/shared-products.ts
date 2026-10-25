import type { PlatformState } from "./store";
import type { CatalogProduct } from "@/features/products/catalog";
import { normalizeSharedGuideShop } from "./shared-guide-shop";

/** Keep legacy shop product URLs while sourcing their content from the shared catalog. */
export function normalizeSharedProducts(state: PlatformState): PlatformState {
  const originals = state.products.filter(
    (product) => !product.shopOwner || product.shopOwner === "platform",
  );
  let changed = false;
  const products = state.products.map((product) => {
    if (!product.shopOwner || product.shopOwner === "platform") return product;
    let source = originals.find((item) => item.id === product.sourceProductId);
    if (!source) {
      const excluded = originals.filter(
        (item) =>
          state.shops[product.shopOwner!]?.excludedProductIds.includes(
            item.id,
          ) && item.createdAt === product.createdAt,
      );
      const matches = excluded.filter(
        (item) =>
          excluded.length === 1 ||
          item.title === product.title ||
          (!!item.etsyListingId &&
            item.etsyListingId === product.etsyListingId) ||
          (item.image.src === product.image.src &&
            JSON.stringify(item.image.crop) ===
              JSON.stringify(product.image.crop)),
      );
      if (matches.length === 1) source = matches[0];
    }
    if (!source) {
      changed = true;
      return { ...product, shopOwner: "platform" };
    }
    const linked = {
      ...source,
      id: product.id,
      slug: product.slug,
      shopOwner: product.shopOwner,
      sourceProductId: source.id,
    };
    if (JSON.stringify(linked) === JSON.stringify(product)) return product;
    changed = true;
    return linked;
  });
  return normalizeSharedGuideShop(changed ? { ...state, products } : state);
}

export function saveSharedProduct(
  state: PlatformState,
  input: CatalogProduct,
): PlatformState {
  const current = normalizeSharedProducts(state);
  const previous = current.products.find((product) => product.id === input.id);
  const id = previous?.sourceProductId ?? input.id;
  const original = current.products.find((product) => product.id === id);
  const product: CatalogProduct = {
    ...input,
    id,
    sourceProductId: undefined,
    shopOwner: "platform",
    slug: original?.slug ?? input.slug,
    localOnly: true,
    updatedAt: new Date().toISOString(),
  };
  return normalizeSharedProducts({
    ...current,
    shops:
      !original && current.shops.platform?.design?.productIds
        ? {
            ...current.shops,
            platform: {
              ...current.shops.platform,
              design: {
                ...current.shops.platform.design,
                productIds: [
                  ...new Set([...current.shops.platform.design.productIds, id]),
                ],
              },
            },
          }
        : current.shops,
    products: original
      ? current.products.map((item) => (item.id === id ? product : item))
      : [product, ...current.products],
  });
}

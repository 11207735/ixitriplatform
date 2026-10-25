import type { PlatformState } from "./store";
import type { ShopSettings } from "./shop-catalog";

/** Consolidate existing shops once; future guides inherit the shared shop directly. */
export function normalizeSharedGuideShop(state: PlatformState): PlatformState {
  const canonicalId = (id: string) =>
    state.products.find((product) => product.id === id)?.sourceProductId ?? id;
  const ids = (values: string[]) => [...new Set(values.map(canonicalId))];
  let changed = false;
  const collections = state.collections.map((collection) => {
    const productIds = ids(collection.productIds);
    if (
      collection.owner === "platform" &&
      JSON.stringify(productIds) === JSON.stringify(collection.productIds)
    )
      return collection;
    changed = true;
    return { ...collection, owner: "platform", productIds };
  });
  if (state.sharedGuideShopInitialized)
    return changed ? { ...state, collections } : state;
  const previous = Object.values(state.shops);
  const latestDesign = state.audit.find(
    (entry) =>
      entry.action === "store design saved" &&
      state.shops[entry.entity]?.design,
  );
  const design =
    state.shops.platform?.design ??
    (latestDesign
      ? state.shops[latestDesign.entity].design
      : previous.find((shop) => shop.design)?.design);
  const shared: ShopSettings = {
    assignedProductIds: ids(
      previous.flatMap((shop) => shop.assignedProductIds),
    ),
    excludedProductIds: ids(state.shops.platform?.excludedProductIds ?? []),
    publishedProductIds: ids(
      previous.flatMap((shop) => shop.publishedProductIds ?? []),
    ),
    ...(design
      ? {
          design: {
            ...design,
            ...(design.productIds
              ? { productIds: ids(design.productIds) }
              : {}),
            ...(design.mainProductId
              ? { mainProductId: canonicalId(design.mainProductId) }
              : {}),
          },
        }
      : {}),
  };
  return {
    ...state,
    sharedGuideShopInitialized: true,
    collections,
    shops: { platform: shared },
  };
}

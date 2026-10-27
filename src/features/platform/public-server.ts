import "server-only";
import { initialPlatformState } from "./initial-state";
import {
  readSharedPlatformView,
  sharedStorageEnabled,
} from "./server-database";
import { getShopProducts } from "./shop-catalog";
import type { PlatformState } from "./store";
/** Public catalog/settings only; never serialize accounts, balances or messages. */
export async function readPublicPlatform(): Promise<PlatformState> {
  if (!sharedStorageEnabled()) return initialPlatformState;
  const { state } = await readSharedPlatformView();
  const products = getShopProducts(state, "platform").filter(
    (product) => product.status === "active" && product.publicCollection,
  );
  const ids = new Set(products.map((product) => product.id));
  return {
    ...initialPlatformState,
    settings: state.settings,
    products,
    shops: state.shops.platform ? { platform: state.shops.platform } : {},
    collections: state.collections
      .filter(
        (collection) => collection.owner === "platform" && collection.active,
      )
      .map((collection) => ({
        ...collection,
        productIds: collection.productIds.filter((id) => ids.has(id)),
      })),
  };
}

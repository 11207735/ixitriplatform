import type {
  CatalogProduct,
  CatalogLanguage,
  ProductTranslation,
} from "@/features/products/catalog";
import type { PlatformState } from "./store";

export type ShopCollection = {
  id: string;
  owner: string;
  title: string;
  description: string;
  translations?: Partial<Record<CatalogLanguage, ProductTranslation>>;
  image: string;
  productIds: string[];
  active: boolean;
};
export type ShopSettings = {
  excludedProductIds: string[];
  assignedProductIds: string[];
  design?: ShopDesign;
  publishedProductIds?: string[];
};

export type ShopDesign = {
  backgroundImage?: string;
  profileName?: string;
  profileSubtitle?: string;
  profileSubtitles?: Partial<Record<CatalogLanguage, string>>;
  profileImage?: string;
  profileMotto?: string;
  followers?: number | null;
  brandName?: string;
  collectionsTitle?: string;
  mainProductId?: string | null;
  productIds?: string[];
};

export const SHARED_SHOP_OWNER = "platform";
export function getSharedShopSettings(state: Pick<PlatformState, "shops">) {
  return state.shops[SHARED_SHOP_OWNER];
}

export function getShopProducts(
  state: Pick<PlatformState, "products" | "shops">,
  _owner: string,
) {
  // Retain the owner argument for existing callers; every owner reads the shared shop.
  void _owner;
  const shop = getSharedShopSettings(state);
  return state.products.filter(
    (product) =>
      !shop?.excludedProductIds.includes(product.id) &&
      !product.sourceProductId,
  );
}

/** Tourist shops show products saved by Admin, never automatic fixture replacements. */
export function getGuideStoreProducts(
  state: Pick<PlatformState, "products" | "shops">,
  owner: string,
  design = getSharedShopSettings(state)?.design,
) {
  return getShopProducts(state, owner).filter(
    (product) =>
      (product.localOnly ||
        getSharedShopSettings(state)?.publishedProductIds?.includes(
          product.id,
        )) &&
      product.status === "active" &&
      (!design?.productIds || design.productIds.includes(product.id)),
  );
}

export function newProductId() {
  return `IX-P-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

export function displayPrice(
  product: Pick<CatalogProduct, "price" | "promotionalPrice" | "localOnly">,
) {
  const sale = product.promotionalPrice;
  return product.localOnly &&
    sale &&
    sale.currency === product.price.currency &&
    sale.amountMinor > 0 &&
    sale.amountMinor < product.price.amountMinor
    ? sale
    : product.price;
}

export const defaultGuideShops: Record<string, ShopSettings> = {
  platform: {
    assignedProductIds: [],
    excludedProductIds: [],
  },
};

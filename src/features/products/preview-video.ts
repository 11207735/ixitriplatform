import { guideShopProducts } from "./guide-shop-defaults";
import type { CatalogProduct } from "./catalog";

export function isProductVideoSource(src: string) {
  if (/^\/[a-zA-Z0-9/_ .-]+\.(?:mp4|webm|mov)$/i.test(src))
    return !src.startsWith("//") && !src.split("/").includes("..");
  try {
    const url = new URL(src);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

/** Older saved catalogs can use the corresponding seeded product's reel. */
export function productPreviewVideo(
  product: Pick<CatalogProduct, "id" | "previewVideo">,
) {
  const src =
    product.previewVideo === undefined
      ? guideShopProducts.find((item) => item.id === product.id)?.previewVideo
      : product.previewVideo;
  return src && isProductVideoSource(src) ? src : undefined;
}

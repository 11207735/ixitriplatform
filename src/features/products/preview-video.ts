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

/** Only use the preview explicitly saved on the product. */
export function productPreviewVideo(
  product: Pick<CatalogProduct, "id" | "previewVideo">,
) {
  const src = product.previewVideo;
  return src && isProductVideoSource(src) ? src : undefined;
}

import type { CatalogProduct } from "@/features/products/catalog";
import type {
  StoreLanguageFilter,
  StoreLocale,
  StorefrontPromotion,
  VerifiedStoreCoupon,
} from "./types";
export function parseStoreLocale(
  value: string | undefined,
  preferred = "EN",
): StoreLocale {
  if (value !== undefined && !["en", "fr", "es"].includes(value)) return "en";
  return value === "en" || value === "fr" || value === "es"
    ? value
    : preferred === "FR"
      ? "fr"
      : preferred === "ES"
        ? "es"
        : "en";
}
export function isVisibleInLanguage(
  product: { productType: string; languages: readonly string[] },
  language: StoreLanguageFilter,
) {
  return (
    language === "all" ||
    (product.productType === "physical" && product.languages.length === 0) ||
    product.languages.includes(language.toUpperCase())
  );
}
/** HTTPS Etsy listing identity; preserve Admin's exact URL, including query parameters. */
export function validateEtsyListingUrl(
  value: string | null,
  listingId: string | null = null,
): string | null {
  // URL() silently removes tabs/newlines and trims spaces. Such inputs cannot
  // safely be preserved as an exact HTTP Location header.
  if (!value || /[\s\\\u0000-\u001f\u007f]/.test(value)) return null;
  try {
    const url = new URL(value);
    const match = url.pathname.match(
      /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?listing\/(\d{1,30})(?:\/[a-zA-Z0-9_-]+)?\/?$/,
    );
    if (
      url.protocol !== "https:" ||
      !["etsy.com", "www.etsy.com"].includes(url.hostname) ||
      url.username ||
      url.password ||
      url.port ||
      !match ||
      (listingId && listingId !== match[1])
    )
      return null;
    return value;
  } catch {
    return null;
  }
}
export function getActivePromotion(
  product: CatalogProduct,
  code: string,
  coupon: VerifiedStoreCoupon | undefined,
  destinationApproved: boolean,
  now: number,
): StorefrontPromotion | null {
  if (
    !destinationApproved ||
    !coupon ||
    coupon.code !== code ||
    coupon.status !== "verified" ||
    !coupon.shopId ||
    !/^\d{1,30}$/.test(coupon.shopId) ||
    !coupon.evidenceReference ||
    !product.etsyListingId ||
    !coupon.applicableListingIds.includes(product.etsyListingId)
  )
    return null;
  const dates = [coupon.activeFrom, coupon.expiresAt, coupon.verifiedAt].map(
    Date.parse,
  );
  if (
    dates.some((d) => !Number.isFinite(d)) ||
    now < dates[0] ||
    now >= dates[1] ||
    dates[2] > now
  )
    return null;
  const promo = product.promotionalPrice;
  const discount = coupon.discount;
  if (
    !promo ||
    !Number.isSafeInteger(promo.amountMinor) ||
    !Number.isSafeInteger(discount.amountMinor) ||
    discount.amountMinor <= 0 ||
    promo.amountMinor <= 0 ||
    discount.currency !== product.price.currency ||
    promo.currency !== product.price.currency ||
    promo.amountMinor !== product.price.amountMinor - discount.amountMinor
  )
    return null;
  return { price: promo, discount };
}

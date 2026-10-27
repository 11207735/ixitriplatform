import "server-only";
import {
  readSharedPlatform,
  sharedStorageEnabled,
} from "@/features/platform/server-database";
import { getShopProducts } from "@/features/platform/shop-catalog";
import { normalizeGuideCode } from "@/features/referrals/codes";
import { approvedEtsyDestinations, verifiedStoreCoupons } from "@/config/etsy";
import { validateEtsyListingUrl, getActivePromotion } from "./rules";
import type { StorefrontGuide, StorefrontProduct } from "./types";
import type { CatalogProduct } from "@/features/products/catalog";
import { getGuideShopName } from "@/features/guides/shop-profile";
export async function getStorefrontGuide(
  input: string,
): Promise<StorefrontGuide | null> {
  if (!sharedStorageEnabled()) return null;
  const { state } = await readSharedPlatform();
  const code = normalizeGuideCode(input);
  const source = code
    ? state.guides.find((guide) => guide.code === code)
    : undefined;
  if (!source) return null;
  return {
    name: getGuideShopName(source),
    profileImage: source.profileImage
      ? {
          src: source.profileImage,
          alt: `${getGuideShopName(source)} profile`,
          kind: "catalog_photo",
        }
      : undefined,
    city: source.city,
    referralCode: source.code,
    promoCode: source.code,
    preferredLanguage: source.language,
    status: source.status,
    dataMode: "shared",
    viewCount: source.visits,
  };
}
export function getApprovedEtsyDestination(
  product: CatalogProduct,
): string | null {
  if (
    product.status !== "active" ||
    !product.etsyUrl ||
    approvedEtsyDestinations[product.id] !== product.etsyUrl
  )
    return null;
  return validateEtsyListingUrl(product.etsyUrl, product.etsyListingId);
}
export async function getStorefrontProducts(
  guide: StorefrontGuide,
): Promise<StorefrontProduct[]> {
  if (guide.status !== "approved" || !sharedStorageEnabled()) return [];
  const { state } = await readSharedPlatform();
  return getShopProducts(state, "platform")
    .filter((product) => product.status === "active")
    .map((product) => ({
      id: product.id,
      title: product.title,
      subtitle: product.subtitle,
      featured: product.featured,
      rating: product.ratingVerified ? product.rating : undefined,
      reviewCount: product.ratingVerified ? product.reviewCount : undefined,
      localOnly: product.localOnly,
      description: product.description,
      productType: product.productType,
      category: product.category,
      destinations: product.destinations,
      image: product.image,
      gallery: product.gallery,
      previewVideo: product.previewVideo,
      languages: product.languages,
      translations: product.translations,
      price: product.price,
      promotion: getActivePromotion(
        product,
        guide.promoCode,
        verifiedStoreCoupons.find(
          (c) =>
            c.code === guide.promoCode &&
            product.etsyListingId &&
            c.applicableListingIds.includes(product.etsyListingId),
        ),
        !!getApprovedEtsyDestination(product),
        Date.now(),
      ),
      etsyAvailable: !!getApprovedEtsyDestination(product),
    }));
}

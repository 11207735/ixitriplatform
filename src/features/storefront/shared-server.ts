import "server-only";
import { readSharedPlatform } from "@/features/platform/server-database";
import {
  displayPrice,
  getGuideStoreProducts,
  getSharedShopSettings,
} from "@/features/platform/shop-catalog";
import { getApprovedEtsyDestination } from "./server";
import type { SharedStorefrontSnapshot } from "./shared-contract";
import { normalizeSharedGuideCode } from "./shared-contract";
import type { CatalogImage } from "@/features/products/catalog";
import { getGuideShopName } from "@/features/guides/shop-profile";

const publicImage = (image: CatalogImage): CatalogImage => ({
  src: image.src,
  alt: image.alt,
  kind: image.kind,
  position: image.position,
  crop: image.crop
    ? {
        x: image.crop.x,
        y: image.crop.y,
        width: image.crop.width,
        height: image.crop.height,
        sourceWidth: image.crop.sourceWidth,
        sourceHeight: image.crop.sourceHeight,
      }
    : undefined,
});

export async function getSharedStorefront(
  input: string,
): Promise<SharedStorefrontSnapshot | null> {
  const code = normalizeSharedGuideCode(input);
  const { revision, state } = await readSharedPlatform();
  const guide = state.guides.find((item) => item.code === code);
  if (!guide) return null;
  const design = getSharedShopSettings(state)?.design;
  const products =
    guide.status === "approved" ? getGuideStoreProducts(state, guide.id) : [];
  return {
    revision,
    guide: {
      name: getGuideShopName(guide),
      profileImage: guide.profileImage
        ? {
            src: guide.profileImage,
            alt: `${getGuideShopName(guide)} profile`,
            kind: "catalog_photo",
          }
        : undefined,
      city: guide.city,
      referralCode: guide.code,
      promoCode: guide.code,
      preferredLanguage: guide.language,
      status: guide.status,
      viewCount: guide.visits,
      dataMode: "shared",
    },
    products: products.map((product) => ({
      id: product.id,
      title: product.title,
      description: product.description,
      subtitle: product.subtitle,
      featured: product.featured,
      productType: product.productType,
      category: product.category,
      image: publicImage(product.image),
      gallery: product.gallery?.map(publicImage),
      previewVideo: product.previewVideo,
      rating: product.ratingVerified ? product.rating : undefined,
      reviewCount: product.ratingVerified ? product.reviewCount : undefined,
      languages: product.languages,
      translations: product.translations
        ? Object.fromEntries(
            Object.entries(product.translations).map(([language, entry]) => [
              language,
              { title: entry.title, description: entry.description },
            ]),
          )
        : undefined,
      destinations: product.destinations,
      price: product.price,
      displayPrice: displayPrice(product),
      promotion: null,
      localOnly: false,
      etsyAvailable: !!getApprovedEtsyDestination(product),
    })),
    design: design
      ? {
          backgroundImage: design.backgroundImage,
          profileName: design.profileName,
          profileSubtitle: design.profileSubtitle,
          profileImage: design.profileImage,
          brandName: design.brandName,
          mainProductId: design.mainProductId,
          productIds: design.productIds,
        }
      : undefined,
    collections: state.collections
      .filter(
        (collection) =>
          collection.owner === "platform" &&
          collection.active &&
          guide.status === "approved",
      )
      .map((collection) => ({
        id: collection.id,
        title: collection.title,
        description: collection.description,
        image: collection.image,
        productIds: collection.productIds.filter((id) =>
          products.some((product) => product.id === id),
        ),
      }))
      .filter((collection) => collection.productIds.length > 0),
    settings: {
      name: state.settings.name,
      supportEmail: state.settings.supportEmail,
    },
  };
}

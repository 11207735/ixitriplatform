"use client";
import { usePlatform } from "@/features/platform/store";
import {
  getGuideStoreProducts,
  getSharedShopSettings,
  displayPrice,
  type ShopDesign,
} from "@/features/platform/shop-catalog";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { AdminProduct } from "@/features/admin/types";
import type { StoreLocale, StorefrontGuide, StorefrontProduct } from "../types";
import { storefrontMessages } from "../messages";
import { localizedBio, localizedSubtitle } from "../localized-content";
import { parseStoreLocale } from "../rules";
import { selectMainProduct } from "../shop-presentation";
import { formatMoney } from "@/lib/format";
import { productPreviewVideo } from "@/features/products/preview-video";
import IXITRIMobileShop, { type ShopProduct } from "./ixitri-mobile-shop";
import type { SharedStorefrontSnapshot } from "../shared-contract";
import { getGuideShopName } from "@/features/guides/shop-profile";
function StorefrontBrand() {
  return (
    <span className="sf-brand" aria-label="IXITRI">
      IXITRI
    </span>
  );
}
export function GuideStorefront({
  guide,
  products: serverProducts,
  designOverride,
  sharedSnapshot,
  sharedShopPreview = false,
}: {
  guide: StorefrontGuide;
  products: StorefrontProduct[];
  categories: readonly string[];
  selectedId?: string;
  designOverride?: ShopDesign;
  sharedSnapshot?: SharedStorefrontSnapshot;
  sharedShopPreview?: boolean;
}) {
  const state = usePlatform();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const preview = sharedShopPreview || pathname.startsWith("/preview/");
  const source =
    sharedSnapshot || sharedShopPreview
      ? undefined
      : state.guides.find((item) => item.code === guide.referralCode);
  const owner = sharedShopPreview ? "platform" : source?.id;
  const design =
    designOverride ??
    sharedSnapshot?.design ??
    getSharedShopSettings(state)?.design;
  const products: (AdminProduct | StorefrontProduct)[] = sharedSnapshot
    ? sharedSnapshot.products
    : owner
      ? getGuideStoreProducts(state, owner, design)
      : serverProducts;
  const locale = parseStoreLocale(
    params.get("lang") ?? undefined,
    source?.language ?? guide.preferredLanguage,
  );
  const requestedId = params.get("previewProduct") ?? params.get("product");
  const active = requestedId
    ? products.find((product) => product.id === requestedId)
    : selectMainProduct(products, design);
  const serverProductsById = new Map(
    serverProducts.map((product) => [product.id, product]),
  );
  function adapt(product: AdminProduct | StorefrontProduct): ShopProduct {
    const local = "status" in product;
    const serverProduct = serverProductsById.get(product.id);
    const translation =
      product.translations?.[locale.toUpperCase() as "EN" | "FR" | "ES"];
    const verifiedRating = local ? product.ratingVerified === true : true;
    return {
      id: product.id,
      localOnly: !sharedSnapshot && (product.localOnly || !serverProduct),
      productType: product.productType,
      title: translation?.title?.trim() || product.title,
      image: product.image.src,
      imageCrop: product.image.crop,
      description: translation?.description?.trim() || product.description,
      subtitle: localizedSubtitle(
        locale,
        product.subtitle,
        product.productType,
        translation?.subtitle,
      ),
      rating: verifiedRating ? product.rating : undefined,
      reviewCount: verifiedRating ? product.reviewCount : undefined,
      price: formatMoney(
        local
          ? displayPrice(product)
          : (product.promotion?.price ?? product.displayPrice ?? product.price),
        locale,
      ),
      promoCode: source?.code ?? guide.promoCode,
      categoryId: product.category,
      destinations: product.destinations ?? [],
      travelTypes: [],
      gallery: product.gallery,
      previewVideo: productPreviewVideo(product),
      // Destinations are approved on the server; local URLs never enable checkout.
      etsyHref: serverProduct?.etsyAvailable
        ? `/out/${encodeURIComponent(product.id)}?ref=${encodeURIComponent(guide.referralCode)}&lang=${locale}${preview ? "&preview=1" : ""}`
        : undefined,
    };
  }
  const name = sharedShopPreview
    ? design?.profileName || guide.name
    : source
      ? getGuideShopName(source)
      : guide.name;
  const avatar =
    source?.profileImage || guide.profileImage?.src || design?.profileImage;
  const status = source?.status ?? guide.status;
  if (status !== "approved")
    return (
      <UnavailableStorefront
        guide={{ ...guide, name, status }}
        locale={locale}
      />
    );
  return (
    <IXITRIMobileShop
      key={guide.referralCode}
      engagementEnabled={!!sharedSnapshot && !preview}
      profile={{
        id: guide.referralCode,
        name,
        subtitle: localizedBio(
          locale,
          source?.bios ?? guide.bios,
          design?.profileSubtitles,
          design?.profileSubtitle ?? guide.bio,
        ),
        likes: guide.likeCount,
        views: guide.viewCount,
        verified: (source?.status ?? guide.status) === "approved",
        avatar: avatar ? { src: avatar } : undefined,
      }}
      featuredProduct={active ? adapt(active) : null}
      catalog={products.map(adapt)}
      collections={(
        sharedSnapshot?.collections ??
        state.collections.filter(
          (collection) => collection.active && collection.owner === "platform",
        )
      ).map((collection) => {
        const translation =
          collection.translations?.[locale.toUpperCase() as "EN" | "FR" | "ES"];
        return {
          ...collection,
          title: translation?.title?.trim() || collection.title,
          description:
            translation?.description?.trim() || collection.description,
        };
      })}
      backgroundImage={design?.backgroundImage}
      brandName={
        design?.brandName ||
        sharedSnapshot?.settings.name ||
        state.settings.name
      }
      supportEmail={
        sharedSnapshot?.settings.supportEmail ?? state.settings.supportEmail
      }
      language={locale}
      onLanguageChange={(value) => {
        const next = new URLSearchParams(params.toString());
        next.set("lang", value);
        router.push(`${pathname}?${next}`, { scroll: false });
      }}
    />
  );
}
export function UnavailableStorefront({
  guide,
  locale,
}: {
  guide: StorefrontGuide;
  locale: StoreLocale;
}) {
  const m = storefrontMessages[locale];
  return (
    <div className="storefront-app" lang={locale} dir={"ltr"}>
      <header className="sf-header sf-container">
        <StorefrontBrand />
      </header>
      <main className="sf-unavailable-store sf-container">
        <span className="sf-avatar">{guide.name[0]}</span>
        <p className="sf-eyebrow">
          {m.storefront} · {guide.status}
        </p>
        <h1>{guide.status === "pending" ? m.pending : m.suspended}</h1>
        <p>{m.inactiveNote}</p>
        <Link className="sf-button sf-button-primary" href="/">
          {m.home}
          <ArrowUpRight size={17} />
        </Link>
      </main>
    </div>
  );
}

"use client";
import Image from "next/image";
import type { StorefrontGuide, StorefrontProduct, StoreLocale } from "../types";
import { ProductImage } from "@/features/products/product-image";
import { formatMoney } from "@/lib/format";
export function GuideAvatar({ guide }: { guide: StorefrontGuide }) {
  if (guide.profileImage)
    return (
      <ProductImage
        image={guide.profileImage}
        width={160}
        height={160}
        className="sf-avatar"
      />
    );
  const initial = guide.name.trim().charAt(0).toUpperCase();
  // A monogram image is used until a guide supplies a real profile photo.
  const src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><rect width="80" height="80" rx="40" fill="#c9b28d"/><circle cx="40" cy="40" r="34" fill="none" stroke="#f6eddb" stroke-opacity=".5"/><text x="40" y="53" text-anchor="middle" font-family="Georgia,serif" font-size="38" fill="#302d25">${initial.replace(/[^A-ZÀ-ÖØ-Ý]/g, "G")}</text></svg>`)}`;
  return (
    <Image
      className="sf-avatar"
      src={src}
      alt={guide.name}
      width={44}
      height={44}
      unoptimized
    />
  );
}

export function productCopy(product: StorefrontProduct, locale: StoreLocale) {
  return (
    product.translations?.[locale.toUpperCase() as "EN" | "FR" | "ES"] ?? {
      title: product.title,
      description: product.description,
    }
  );
}
export function Price({
  product,
  locale,
}: {
  product: StorefrontProduct;
  locale: StoreLocale;
}) {
  return (
    <span className="sf-price-values">
      {product.localOnly && product.displayPrice ? (
        <>
          <strong>{formatMoney(product.displayPrice, locale)}</strong>
          {product.displayPrice.amountMinor < product.price.amountMinor && (
            <del>{formatMoney(product.price, locale)}</del>
          )}
          <small>Local price preview</small>
        </>
      ) : product.promotion ? (
        <>
          <del>{formatMoney(product.price, locale)}</del>
          <strong>{formatMoney(product.promotion.price, locale)}</strong>
        </>
      ) : (
        <strong>{formatMoney(product.price, locale)}</strong>
      )}
    </span>
  );
}

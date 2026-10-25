import Link from "next/link";
import { ProductImage } from "@/features/products/product-image";
import {
  localizeProduct,
  productPath,
  type PublicProduct,
} from "@/features/products/repository";
import { formatMoney } from "@/lib/format";
import { displayPrice } from "@/features/platform/shop-catalog";

export function EditorialCard({
  product,
  referral,
  language = "all",
  compact = false,
}: {
  product: PublicProduct;
  referral?: string;
  language?: string;
  compact?: boolean;
}) {
  const localized = localizeProduct(product, language);
  const sale = displayPrice(product);
  return (
    <article
      className={`pw-product${compact ? " pw-product-compact" : ""}`}
      data-product-id={product.id}
      data-product-type={product.productType}
    >
      <Link
        href={productPath(product, referral, language)}
        className="pw-product-image"
        aria-label={`View product: ${localized.title}`}
      >
        <ProductImage image={product.image} width={400} height={480} />
      </Link>
      <div className="pw-product-info">
        <Link href={productPath(product, referral, language)}>
          <h3>{localized.title}</h3>
        </Link>
        <span className="pw-price">{formatMoney(sale)}</span>
      </div>
    </article>
  );
}

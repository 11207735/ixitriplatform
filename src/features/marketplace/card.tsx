import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ProductImage } from "@/features/products/product-image";
import {
  localizeProduct,
  productPath,
  type PublicProduct,
} from "@/features/products/repository";
import { formatMoney } from "@/lib/format";
import { displayPrice } from "@/features/platform/shop-catalog";
export function MarketplaceCard({
  product,
  language = "all",
  referral,
}: {
  product: PublicProduct;
  language?: string;
  referral?: string;
}) {
  const localized = localizeProduct(product, language);
  const sale = displayPrice(product);
  return (
    <article
      className="mp-card"
      data-product-id={product.id}
      data-product-type={product.productType}
    >
      <Link
        href={productPath(product, referral, language)}
        className={`mp-card-image ${product.productType === "physical" ? "mp-physical" : ""}`}
        style={{ aspectRatio: product.imageRatio ?? 0.8 }}
        aria-label={`View product: ${localized.title}`}
      >
        <ProductImage
          image={product.image}
          width={500}
          height={Math.round(500 / (product.imageRatio ?? 0.8))}
        />
        <span className="mp-type">
          {product.productType === "digital"
            ? "DIGITAL DOWNLOAD"
            : "PHYSICAL OBJECT"}
        </span>
        <span className="mp-view">
          View product <ArrowUpRight size={15} />
        </span>
      </Link>
      <div className="mp-card-caption">
        <span>{product.discoveryCategory ?? product.category}</span>
        <span>Demo</span>
      </div>
      <Link href={productPath(product, referral, language)}>
        <h3>{localized.title}</h3>
      </Link>
      <div className="mp-card-bottom">
        <span>
          {sale !== product.price && <del>{formatMoney(product.price)} </del>}
          {formatMoney(sale)}{" "}
          <small>{product.localOnly ? "preview price" : "sample price"}</small>
        </span>
        <span>
          {product.productType === "digital"
            ? product.languages.join(" · ")
            : "Artisan collection"}
        </span>
      </div>
    </article>
  );
}

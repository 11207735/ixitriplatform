import Image from "next/image";
import { ProductImage } from "@/features/products/product-image";
import type { CatalogImage } from "@/features/products/catalog";
export function ProductCover({
  cover,
  title,
  large = false,
  image,
}: {
  cover: string;
  title: string;
  large?: boolean;
  image?: CatalogImage;
}) {
  if (image)
    return (
      <ProductImage
        image={image}
        width={large ? 160 : 38}
        height={large ? 200 : 48}
        className={large ? "ad-cover-large" : "ad-cover-image"}
      />
    );
  return (
    <Image
      src={`/admin/covers/${cover}.svg`}
      alt={`${title} — illustrative cover`}
      width={large ? 160 : 38}
      height={large ? 200 : 48}
      className={large ? "ad-cover-large" : "ad-cover-image"}
    />
  );
}

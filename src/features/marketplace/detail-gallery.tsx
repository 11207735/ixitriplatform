"use client";
import { useState } from "react";
import { ProductImage } from "@/features/products/product-image";
import type { CatalogImage } from "@/features/products/catalog";
export function DetailGallery({
  images,
  physical = false,
}: {
  images: CatalogImage[];
  physical?: boolean;
}) {
  const [selected, setSelected] = useState(0);
  return (
    <div className="mp-detail-gallery">
      <div className={physical ? "mp-physical" : ""}>
        <ProductImage
          image={images[selected]}
          width={900}
          height={900}
          priority
        />
      </div>
      {images.length > 1 && (
        <div className="mp-thumbnails">
          {images.map((image, i) => (
            <button
              key={image.src + i}
              onClick={() => setSelected(i)}
              aria-label={`View image ${i + 1}`}
              aria-pressed={selected === i}
            >
              <ProductImage image={image} width={75} height={75} />
            </button>
          ))}
        </div>
      )}
      <p className="mp-demo-note">
        Illustrative sample imagery. Product details require a verified listing.
      </p>
    </div>
  );
}

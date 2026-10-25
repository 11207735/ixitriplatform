"use client";
import { useState } from "react";
import Image from "next/image";
import type { CatalogImage } from "./catalog";
import { isCatalogImageSource } from "./images";
import { CroppedArtwork } from "./cropped-artwork";
export function ProductImage({
  image,
  width = 400,
  height = 400,
  className = "",
  priority = false,
}: {
  image: CatalogImage;
  width?: number;
  height?: number;
  className?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const safe = isCatalogImageSource(image.src);
  if (safe && image.crop && !failed)
    return (
      <CroppedArtwork
        src={image.src}
        alt={image.alt}
        crop={image.crop}
        className={className}
        width={width}
        height={height}
      />
    );
  return (
    <Image
      src={!safe || failed ? "/admin/covers/sand.svg" : image.src}
      data-image-kind={image.kind}
      alt={
        failed ? "Product image unavailable; illustrative fallback" : image.alt
      }
      width={width}
      height={height}
      className={className}
      style={{
        objectPosition: image.position ?? "center",
        transformOrigin: image.position ?? "center",
        objectFit: image.kind === "illustration" ? "contain" : "cover",
      }}
      unoptimized={
        image.src.startsWith("https:") || image.src.startsWith("data:")
      }
      priority={priority}
      onError={() => setFailed(true)}
    />
  );
}

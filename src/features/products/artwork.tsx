"use client";
import { useState } from "react";
import Image from "next/image";
import type { CatalogImage } from "./catalog";
import { CroppedArtwork } from "./cropped-artwork";
import { isCatalogImageSource } from "./images";

export function Artwork({
  src,
  alt,
  className = "",
  crop,
  priority = false,
}: {
  src: string;
  alt: string;
  className?: string;
  crop?: CatalogImage["crop"];
  priority?: boolean;
}) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const unavailable = failedSource === src || !isCatalogImageSource(src);
  const source = unavailable ? "/admin/covers/sand.svg" : src;
  if (crop && !unavailable)
    return (
      <CroppedArtwork
        src={source}
        alt={alt}
        crop={crop}
        className={className}
        onError={() => setFailedSource(src)}
      />
    );
  return (
    <Image
      src={source}
      alt={unavailable ? "Image unavailable; illustrative placeholder" : alt}
      className={className}
      width={800}
      height={800}
      sizes="(min-width: 1024px) 400px, 50vw"
      priority={priority}
      unoptimized={source.startsWith("https:") || source.startsWith("data:")}
      onError={() => setFailedSource(src)}
    />
  );
}

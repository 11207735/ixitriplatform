import type { CatalogImage } from "./catalog";

export function CroppedArtwork({
  src,
  alt,
  crop,
  className,
  width,
  height,
  onError,
}: {
  src: string;
  alt: string;
  crop: NonNullable<CatalogImage["crop"]>;
  className?: string;
  width?: number;
  height?: number;
  onError?: () => void;
}) {
  return (
    <svg
      role="img"
      aria-label={alt}
      className={className}
      width={width ?? "100%"}
      height={height ?? "100%"}
      viewBox={`${crop.x} ${crop.y} ${crop.width} ${crop.height}`}
      preserveAspectRatio="xMidYMid slice"
    >
      <image
        href={src}
        width={crop.sourceWidth}
        height={crop.sourceHeight}
        onError={onError}
      />
    </svg>
  );
}

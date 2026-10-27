import type { CatalogImage, CatalogProduct } from "@/features/products/catalog";

/** Artwork windows from the supplied design; the surrounding UI is rendered in HTML. */
export function referenceArtwork(
  x: number,
  y: number,
  width: number,
  height: number,
): CatalogImage {
  return {
    src: "/storefront/luxury/reference-ui.png",
    alt: "Morocco template artwork from the supplied shop design",
    kind: "illustration",
    crop: { x, y, width, height, sourceWidth: 854, sourceHeight: 1842 },
  };
}

export const guideShopProducts: CatalogProduct[] = [
  {
    id: "IX-MOROCCO-SCRAPBOOK",
    previewVideo: "/storefront/previews/morocco-scrapbook.mp4",
    title: "Morocco Scrapbook Template",
    category: "Scrapbooks" as const,
    description:
      "Keep your Morocco photographs, travel notes, and favourite memories in an editable scrapbook template.",
    image: referenceArtwork(49, 577, 417, 412),
    categoryImage: referenceArtwork(48, 1103, 373, 151),
    featured: true,
  },
  {
    id: "IX-MOROCCO-GIFTS",
    previewVideo: "/storefront/previews/morocco-gifts.mp4",
    title: "Morocco Gift Templates",
    category: "Gifts" as const,
    description:
      "Personal gift templates inspired by the warm colours, flowers, and craft of Morocco.",
    image: referenceArtwork(441, 1103, 370, 151),
  },
  {
    id: "IX-MOROCCO-JOURNALS",
    previewVideo: "/storefront/previews/morocco-journals.mp4",
    title: "Morocco Journal Templates",
    category: "Journals" as const,
    description:
      "Printable journal templates for travel notes, little discoveries, and stories worth keeping.",
    image: referenceArtwork(48, 1349, 373, 165),
  },
  {
    id: "IX-MOROCCO-INSTAGRAM",
    previewVideo: "/storefront/previews/morocco-instagram.mp4",
    title: "Morocco Instagram Posts Templates",
    category: "Instagram Posts" as const,
    description:
      "Editable Instagram post templates for sharing your Marrakech photographs and travel stories.",
    image: referenceArtwork(441, 1349, 370, 165),
  },
].map((product) => ({
  ...product,
  slug: product.title.toLowerCase().replaceAll(" ", "-"),
  subtitle: "Digital Download · PDF | Editable in Canva",
  localOnly: true,
  shopOwner: "platform",
  productType: "digital",
  status: "active",
  cover: "terracotta",
  languages: ["EN", "FR", "ES"],
  destinations: ["Morocco", "Marrakech"],
  price: { amountMinor: 599, currency: "USD" },
  promotionalPrice: null,
  commission: { amountMinor: 500, currency: "USD" },
  etsyUrl: null,
  etsyListingId: null,
  gallery: [product.image],
  createdAt: "2026-10-20T00:00:00.000Z",
  updatedAt: "2026-10-20T00:00:00.000Z",
}));

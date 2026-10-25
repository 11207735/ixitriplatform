import type { Money, ProductType } from "@/domain/types";
import { guideShopProducts } from "./guide-shop-defaults";
export type CatalogLanguage = "EN" | "FR" | "ES";
export const catalogCategories = [
  "Desert Scrapbooks",
  "Marrakech Travel Guides",
  "Moroccan Memory Kits",
  "Essaouira Collections",
  "Ourika Valley Memories",
  "Leather & Travel Accessories",
  "Artisan Home & Gifts",
  "Moroccan Textiles",
  "Scrapbook Styles",
  "Instagram Stories",
  "Instagram Posts",
  "T-shirt Designs",
  "Hoodie Designs",
  "Canva Templates",
  "Journal Templates",
  "Clothing",
  "Scrapbooks",
  "Gifts",
  "Journals",
] as const;
export type CatalogCategory = (typeof catalogCategories)[number];
/** Canonical presentation and policy fixture, shared by admin and guide adapters. */
export interface ProductTranslation {
  title: string;
  description: string;
}
export interface CatalogImage {
  src: string;
  alt: string;
  kind: "illustration" | "generated_photo" | "catalog_photo";
  position?: string;
  crop?: {
    x: number;
    y: number;
    width: number;
    height: number;
    sourceWidth: number;
    sourceHeight: number;
  };
}
export interface CatalogProduct {
  /** Product-specific reel; null explicitly disables a seeded preview. */
  previewVideo?: string | null;
  subtitle?: string;
  /** Illustrative ratings supplied with the reference design. */
  rating?: number;
  ratingVerified?: boolean;
  reviewCount?: string;
  categoryImage?: CatalogImage;
  /** Browser workspace ownership; absent on the original shared catalog. */
  shopOwner?: string;
  sourceProductId?: string;
  localOnly?: boolean;
  publicCollection?: boolean;
  slug?: string;
  featured?: boolean;
  destinations?: string[];
  gallery?: CatalogImage[];
  imageRatio?: number;
  discoveryCategory?: string;
  productType: ProductType;
  image: CatalogImage;
  translations?: Partial<Record<CatalogLanguage, ProductTranslation>>;
  createdAt: string;
  updatedAt: string;
  id: string;
  title: string;
  description: string;
  cover: string;
  category: CatalogCategory;
  etsyUrl: string | null;
  etsyListingId: string | null;
  price: Money;
  etsyPrice?: Money;
  promotionalPrice: Money | null;
  commission: Money;
  languages: CatalogLanguage[];
  status: "active" | "inactive";
}
const usd = (amountMinor: number): Money => ({ amountMinor, currency: "USD" });
const digitalProducts: Omit<
  CatalogProduct,
  "productType" | "image" | "createdAt" | "updatedAt"
>[] = [
  {
    id: "IX-P001",
    category: "Marrakech Travel Guides",
    title: "Marrakech, beyond the map",
    description:
      "Hidden courtyards, local tables and a slower way to explore Marrakech.",
    cover: "terracotta",
    etsyUrl: "https://www.etsy.com/listing/1000000001/ixitri-demo-marrakech",
    etsyListingId: "1000000001",
    price: usd(1200),
    promotionalPrice: usd(1000),
    commission: usd(300),
    languages: ["EN", "FR"],
    status: "active",
  },
  {
    id: "IX-P002",
    category: "Moroccan Memory Kits",
    title: "Your Morocco travel companion",
    description:
      "A thoughtfully planned journey from the medina to the mountains.",
    cover: "sage",
    etsyUrl: "https://www.etsy.com/listing/1000000002/ixitri-demo-morocco",
    etsyListingId: "1000000002",
    price: usd(1800),
    promotionalPrice: usd(1500),
    commission: usd(500),
    languages: ["EN", "FR", "ES"],
    status: "active",
  },
  {
    id: "IX-P003",
    category: "Moroccan Memory Kits",
    title: "The art of getting lost in Fès",
    description: "Discover the stories and craft behind the ancient medina.",
    cover: "blue",
    etsyUrl: "https://www.etsy.com/listing/1000000003/ixitri-demo-fes",
    etsyListingId: "1000000003",
    price: usd(1000),
    promotionalPrice: null,
    commission: usd(300),
    languages: ["EN", "FR"],
    status: "active",
  },
  {
    id: "IX-P004",
    category: "Essaouira Collections",
    title: "A weekend in Essaouira",
    description:
      "A coastal city journal of ocean walks, galleries and local flavors.",
    cover: "sand",
    etsyUrl: "https://www.etsy.com/listing/1000000004/ixitri-demo-essaouira",
    etsyListingId: "1000000004",
    price: usd(1400),
    promotionalPrice: null,
    commission: usd(300),
    languages: ["EN", "ES"],
    status: "inactive",
  },
  {
    id: "IX-P005",
    category: "Moroccan Memory Kits",
    title: "The Atlas slow travel planner",
    description: "A printable itinerary for mindful mountain travel.",
    cover: "sage",
    etsyUrl: "https://www.etsy.com/listing/1000000005/ixitri-demo-atlas",
    etsyListingId: "1000000005",
    price: usd(1600),
    promotionalPrice: usd(1400),
    commission: usd(500),
    languages: ["EN", "FR", "ES"],
    status: "active",
  },
  {
    id: "IX-P006",
    category: "Moroccan Memory Kits",
    title: "Moroccan flavors field notes",
    description: "A food discovery journal for the curious traveler.",
    cover: "terracotta",
    etsyUrl: "https://www.etsy.com/listing/1000000006/ixitri-demo-flavors",
    etsyListingId: "1000000006",
    price: usd(900),
    promotionalPrice: null,
    commission: usd(300),
    languages: ["EN"],
    status: "inactive",
  },
  {
    id: "IX-P101",
    title: "Agafay Desert Scrapbook",
    description:
      "Collect golden-hour moments, desert stories and memories of your Moroccan adventure.",
    cover: "terracotta",
    category: "Desert Scrapbooks",
    etsyUrl: "https://www.etsy.com/listing/1000000101/ixitri-demo-agafay",
    etsyListingId: "1000000101",
    price: usd(1000),
    promotionalPrice: usd(900),
    commission: usd(500),
    languages: ["EN", "FR", "ES"],
    status: "active",
  },
  {
    id: "IX-P102",
    title: "Ourika Valley Memory Journal",
    description:
      "A beautifully printable journal for waterfalls, mountain villages and shared stories.",
    cover: "sage",
    category: "Ourika Valley Memories",
    etsyUrl: "https://www.etsy.com/listing/1000000102/ixitri-demo-ourika",
    etsyListingId: "1000000102",
    price: usd(1500),
    promotionalPrice: null,
    commission: usd(500),
    languages: ["EN", "FR", "ES"],
    status: "active",
  },
];

// Translations remain part of the central catalog, never per-guide copies.
const translations: Record<
  string,
  Partial<Record<CatalogLanguage, ProductTranslation>>
> = {
  "IX-P001": {
    FR: {
      title: "Marrakech, au-delà du plan",
      description:
        "Cours cachées, tables locales et une autre façon de découvrir Marrakech.",
    },
  },
  "IX-P002": {
    FR: {
      title: "Votre compagnon de voyage au Maroc",
      description: "Un voyage préparé avec soin, des médinas aux montagnes.",
    },
    ES: {
      title: "Tu compañero de viaje por Marruecos",
      description: "Un viaje pensado con cuidado, de la medina a las montañas.",
    },
  },
  "IX-P003": {
    FR: {
      title: "L’art de se perdre à Fès",
      description:
        "Découvrez les histoires et les savoir-faire de l’ancienne médina.",
    },
  },
  "IX-P005": {
    FR: {
      title: "L’Atlas, à votre rythme",
      description:
        "Un itinéraire imprimable pour profiter des montagnes en douceur.",
    },
    ES: {
      title: "El Atlas, a tu ritmo",
      description:
        "Un itinerario imprimible para viajar despacio por las montañas.",
    },
  },
  "IX-P101": {
    FR: {
      title: "Carnet de souvenirs du désert d’Agafay",
      description:
        "Gardez les lumières dorées, les récits du désert et les souvenirs de votre aventure.",
    },
    ES: {
      title: "Álbum de recuerdos del desierto de Agafay",
      description:
        "Conserva la luz dorada, las historias del desierto y los recuerdos de tu aventura.",
    },
  },
  "IX-P102": {
    FR: {
      title: "Carnet de souvenirs de la vallée de l’Ourika",
      description:
        "Un carnet à imprimer pour les cascades, les villages et les souvenirs partagés.",
    },
    ES: {
      title: "Diario de recuerdos del valle de Ourika",
      description:
        "Un diario imprimible para cascadas, pueblos de montaña y recuerdos compartidos.",
    },
  },
};
const sampleProducts: CatalogProduct[] = [
  ...digitalProducts.map((product) => ({
    ...product,
    productType: "digital" as const,
    image: {
      src: `/admin/covers/${product.cover}.svg`,
      alt: `${product.title} — illustrative cover`,
      kind: "illustration" as const,
    },
    translations: translations[product.id],
    createdAt: "2026-08-02T00:00:00.000Z",
    updatedAt: "2026-10-10T00:00:00.000Z",
  })),
  {
    id: "IX-P201",
    title: "The Medina Leather Crossbody",
    description:
      "A warm cognac travel bag inspired by Moroccan leather craft. Illustrative product; size, materials and shipping require a real Etsy listing.",
    productType: "physical",
    category: "Leather & Travel Accessories",
    cover: "terracotta",
    image: {
      src: "/storefront/artisan-collection.png",
      alt: "AI-generated illustration of a cognac leather crossbody bag in a Moroccan riad",
      kind: "generated_photo",
      position: "0% 65%",
    },
    languages: [],
    price: usd(4800),
    promotionalPrice: null,
    commission: usd(500),
    etsyUrl: null,
    etsyListingId: null,
    status: "active",
    createdAt: "2026-10-10T00:00:00.000Z",
    updatedAt: "2026-10-10T00:00:00.000Z",
    translations: {
      FR: {
        title: "Le sac en cuir de la médina",
        description:
          "Un sac de voyage couleur cognac inspiré de l’artisanat marocain. Produit illustratif ; dimensions et livraison à confirmer sur Etsy.",
      },
      ES: {
        title: "El bolso de cuero de la medina",
        description:
          "Un bolso de viaje color coñac inspirado en la artesanía marroquí. Producto ilustrativo; medidas y envío por confirmar en Etsy.",
      },
    },
  },
  {
    id: "IX-P202",
    title: "Riad Ceramic Keepsake Bowl",
    description:
      "An ivory-and-green ceramic keepsake inspired by Moroccan artisan work. Sample imagery; a confirmed listing will specify materials and delivery.",
    productType: "physical",
    category: "Artisan Home & Gifts",
    cover: "sage",
    image: {
      src: "/storefront/artisan-collection.png",
      alt: "AI-generated illustration of a cream and green ceramic bowl",
      kind: "generated_photo",
      position: "50% 65%",
    },
    languages: [],
    price: usd(2600),
    promotionalPrice: null,
    commission: usd(300),
    etsyUrl: null,
    etsyListingId: null,
    status: "active",
    createdAt: "2026-10-10T00:00:00.000Z",
    updatedAt: "2026-10-10T00:00:00.000Z",
    translations: {
      FR: {
        title: "Le bol souvenir du riad",
        description:
          "Un souvenir en céramique ivoire et vert, inspiré de l’artisanat marocain. Visuel illustratif ; détails et livraison à confirmer sur Etsy.",
      },
      ES: {
        title: "El cuenco de recuerdos del riad",
        description:
          "Un recuerdo de cerámica en marfil y verde inspirado en la artesanía marroquí. Imagen ilustrativa; detalles y envío por confirmar.",
      },
    },
  },
  {
    id: "IX-P203",
    title: "The Ourika Woven Scarf",
    description:
      "Soft sage tones and woven textures inspired by Morocco. Illustrative item; fabric, dimensions and shipping must be confirmed on Etsy.",
    productType: "physical",
    category: "Moroccan Textiles",
    cover: "sand",
    image: {
      src: "/storefront/artisan-collection.png",
      alt: "AI-generated illustration of a folded sage-green woven scarf",
      kind: "generated_photo",
      position: "100% 65%",
    },
    languages: [],
    price: usd(3200),
    promotionalPrice: null,
    commission: usd(500),
    etsyUrl: null,
    etsyListingId: null,
    status: "active",
    createdAt: "2026-10-10T00:00:00.000Z",
    updatedAt: "2026-10-10T00:00:00.000Z",
    translations: {
      FR: {
        title: "L’écharpe tissée de l’Ourika",
        description:
          "Des tons sauge et des textures inspirées du Maroc. Article illustratif ; tissu, dimensions et livraison à confirmer sur Etsy.",
      },
      ES: {
        title: "La bufanda tejida de Ourika",
        description:
          "Tonos salvia y texturas inspiradas en Marruecos. Artículo ilustrativo; tejido, medidas y envío por confirmar en Etsy.",
      },
    },
  },
];

// Presentation metadata belongs to the shared fixture, not a homepage copy.
const editorialMetadata: Record<string, Partial<CatalogProduct>> = {
  "IX-P001": {
    destinations: ["Marrakech"],
    discoveryCategory: "Morocco Guides",
    featured: true,
    imageRatio: 0.78,
    image: {
      src: "/marketplace/marrakech.png",
      alt: "AI-generated sample Marrakech scrapbook spread",
      kind: "generated_photo",
    },
  },
  "IX-P002": {
    destinations: [
      "Marrakech",
      "Agafay Desert",
      "Essaouira",
      "Ourika Valley",
      "Atlas Mountains",
    ],
    discoveryCategory: "Travel Templates",
    imageRatio: 1.1,
    image: {
      src: "/marketplace/essaouira.png",
      alt: "AI-generated sample coastal travel journal",
      kind: "generated_photo",
    },
  },
  "IX-P003": {
    destinations: ["Fès"],
    discoveryCategory: "Printable Memory Kits",
    imageRatio: 0.82,
    image: {
      src: "/marketplace/fes.png",
      alt: "AI-generated sample Moroccan photo journal",
      kind: "generated_photo",
    },
  },
  "IX-P004": {
    destinations: ["Essaouira"],
    discoveryCategory: "Digital Scrapbooks",
    imageRatio: 0.8,
    image: {
      src: "/marketplace/essaouira.png",
      alt: "AI-generated Essaouira sample scrapbook",
      kind: "generated_photo",
    },
  },
  "IX-P005": {
    destinations: ["Atlas Mountains"],
    discoveryCategory: "Travel Templates",
    imageRatio: 0.72,
    image: {
      src: "/marketplace/atlas.png",
      alt: "AI-generated sample linen travel planner",
      kind: "generated_photo",
    },
  },
  "IX-P101": {
    destinations: ["Agafay Desert"],
    discoveryCategory: "Digital Scrapbooks",
    featured: true,
    imageRatio: 0.88,
    image: {
      src: "/marketplace/agafay.png",
      alt: "AI-generated sample Agafay desert memory book",
      kind: "generated_photo",
    },
  },
  "IX-P102": {
    destinations: ["Ourika Valley"],
    discoveryCategory: "Digital Scrapbooks",
    featured: true,
    imageRatio: 1.08,
    image: {
      src: "/marketplace/ourika.png",
      alt: "AI-generated sample travel memory journal",
      kind: "generated_photo",
    },
  },
  "IX-P201": {
    destinations: ["Marrakech"],
    discoveryCategory: "Handmade Crafts",
    imageRatio: 0.85,
  },
  "IX-P202": {
    destinations: ["Marrakech", "Essaouira"],
    discoveryCategory: "Home & Decor",
    featured: true,
    imageRatio: 1.08,
  },
  "IX-P203": {
    destinations: ["Ourika Valley", "Atlas Mountains"],
    discoveryCategory: "Moroccan Fashion",
    imageRatio: 0.76,
  },
};
const legacyCatalogProducts: CatalogProduct[] = sampleProducts.map(
  (product) => {
    const enriched = { ...product, ...editorialMetadata[product.id] };
    const destinationIndex = [
      "Marrakech",
      "Agafay Desert",
      "Essaouira",
      "Ourika Valley",
      "Atlas Mountains",
    ].indexOf(enriched.destinations?.[0] ?? "");
    return {
      ...enriched,
      slug: product.title
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, ""),
      gallery: [
        enriched.image,
        ...(enriched.productType === "digital" && destinationIndex >= 0
          ? [
              {
                src: `/marketplace/destination-${destinationIndex}.png`,
                alt: `${enriched.destinations?.[0]} — AI-generated sample destination illustration`,
                kind: "generated_photo" as const,
              },
            ]
          : []),
      ],
    };
  },
);

/** Creative digital sample inventory. Legacy records remain available to existing dashboard previews. */
const creativeProduct = (
  id: string,
  title: string,
  slug: string,
  category: CatalogCategory,
  asset: string,
  amountMinor: number,
  description: string,
  languages: CatalogLanguage[] = ["EN", "FR", "ES"],
): CatalogProduct => ({
  id,
  title,
  slug,
  category,
  discoveryCategory: category,
  description,
  publicCollection: true,
  productType: "digital",
  status: "active",
  featured: category === "Scrapbook Styles",
  image: {
    src: `/marketplace/${asset}.png`,
    alt: `${title} — AI-generated digital product preview`,
    kind: "generated_photo",
  },
  gallery: [
    {
      src: `/marketplace/${asset}.png`,
      alt: `${title} — AI-generated digital product preview`,
      kind: "generated_photo",
    },
  ],
  imageRatio: 1,
  cover: "sage",
  languages,
  price: { amountMinor, currency: "MAD" },
  promotionalPrice: null,
  commission: { amountMinor: 0, currency: "MAD" },
  etsyUrl: null,
  etsyListingId: null,
  createdAt: "2026-10-11T00:00:00.000Z",
  updatedAt: "2026-10-11T00:00:00.000Z",
});
export const catalogProducts: CatalogProduct[] = [
  ...guideShopProducts,
  ...legacyCatalogProducts,
  creativeProduct(
    "IX-P301",
    "Vintage Botanical Scrapbook Papers",
    "vintage-botanical-scrapbook-papers",
    "Scrapbook Styles",
    "vintage-paper",
    6700,
    "Sample downloadable scrapbook paper designs with muted botanical patterns. This preview illustrates printable artwork; file formats, page sizes, and license terms will be confirmed on a live Etsy listing.",
  ),
  creativeProduct(
    "IX-P302",
    "Junk Journal Ephemera Kit",
    "junk-journal-ephemera-kit",
    "Scrapbook Styles",
    "journal-kit",
    7900,
    "Sample printable journal elements inspired by book pages and botanical collage. Preview materials illustrate the digital artwork; no paper journal or craft supplies are shipped.",
  ),
  creativeProduct(
    "IX-P303",
    "Vintage Collage & Memory Pages",
    "vintage-collage-memory-pages",
    "Scrapbook Styles",
    "vintage-paper",
    3200,
    "Sample digital scrapbook layouts for layering photographs, notes, and patterned papers. Printable files and editing compatibility require confirmation on a live listing.",
  ),
  creativeProduct(
    "IX-P304",
    "Editorial Instagram Story Templates",
    "editorial-instagram-story-templates",
    "Instagram Stories",
    "social-templates",
    4500,
    "Sample portrait templates for Instagram stories in an ivory and sage editorial style. Editing software, dimensions, included pages, and usage rights will be specified on a verified listing.",
  ),
  creativeProduct(
    "IX-P305",
    "Botanical Instagram Post Templates",
    "botanical-instagram-post-templates",
    "Instagram Posts",
    "social-templates",
    4900,
    "Sample square Instagram post layouts for a coordinated botanical feed. This is a digital template preview; editing compatibility and licensing require a confirmed Etsy listing.",
    ["EN"],
  ),
  creativeProduct(
    "IX-P306",
    "Slow Days Botanical T-shirt Design",
    "slow-days-botanical-t-shirt-design",
    "T-shirt Designs",
    "tshirt-design",
    3900,
    "Sample downloadable botanical print artwork for T-shirt projects. The garment is a design mockup and is not included. File formats, print dimensions, and commercial-use rights require confirmation on Etsy.",
    ["EN"],
  ),
  creativeProduct(
    "IX-P307",
    "Stay Creative Hoodie Design",
    "stay-creative-hoodie-design",
    "Hoodie Designs",
    "hoodie-design",
    5900,
    "Sample downloadable graphic for hoodie design projects. The hoodie is a preview mockup; no clothing is shipped. Print-ready files and license terms will be confirmed on a live Etsy listing.",
    ["EN"],
  ),
];

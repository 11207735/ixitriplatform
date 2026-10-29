import type { Money, ProductType } from "@/domain/types";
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
/** Shared product presentation and policy contract. */
export interface ProductTranslation {
  title: string;
  description: string;
  subtitle?: string;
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

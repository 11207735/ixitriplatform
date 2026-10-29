import type { GuideApprovalStatus } from "@/features/guides/types";
import type { Money, ProductType } from "@/domain/types";
import type {
  CatalogImage,
  CatalogLanguage,
  ProductTranslation,
} from "@/features/products/catalog";
export type StoreLocale = "en" | "fr" | "es";
export type StoreLanguageFilter = StoreLocale | "all";
/** Public projection: no private identity, payout details, commissions or policy fields. */
export interface StorefrontGuide {
  bio?: string;
  bios?: Partial<Record<CatalogLanguage, string>>;
  likeCount?: number;
  viewCount?: number;
  profileImage?: CatalogImage;
  followerCount?: number;
  reviewRating?: number;
  name: string;
  city: string;
  referralCode: string;
  promoCode: string;
  preferredLanguage: CatalogLanguage;
  status: GuideApprovalStatus;
  dataMode: "demo" | "shared";
}
export interface StorefrontPromotion {
  price: Money;
  discount: Money;
}
export interface StorefrontProduct {
  previewVideo?: string | null;
  subtitle?: string;
  featured?: boolean;
  rating?: number;
  reviewCount?: string;
  destinations?: string[];
  localOnly?: boolean;
  gallery?: CatalogImage[];
  displayPrice?: Money;
  id: string;
  title: string;
  description: string;
  productType: ProductType;
  category: string;
  image: CatalogImage;
  languages: CatalogLanguage[];
  translations?: Partial<Record<CatalogLanguage, ProductTranslation>>;
  price: Money;
  promotion: StorefrontPromotion | null;
  etsyAvailable: boolean;
}
/** Populated only after authentic supported Etsy coupon verification. Empty in preview configuration. */
export interface VerifiedStoreCoupon {
  code: string;
  status: "verified" | "inactive" | "unverified";
  shopId: string;
  verifiedAt: string;
  evidenceReference: string;
  activeFrom: string;
  expiresAt: string;
  applicableListingIds: readonly string[];
  discount: Money;
}

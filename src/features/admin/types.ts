import type {
  CatalogProduct,
  CatalogLanguage,
} from "@/features/products/catalog";
import type { Money } from "@/domain/types";
export type AdminLanguage = CatalogLanguage;
export type DemoGuideStatus = "pending" | "approved" | "rejected" | "suspended";
export type AdminProduct = CatalogProduct;
export interface AdminGuide {
  id: string;
  name: string;
  shopName?: string;
  bios?: Partial<Record<CatalogLanguage, string>>;
  profileImage?: string;
  shopUpdatedAt?: string;
  email: string;
  city: string;
  area?: string;
  code: string;
  language: AdminLanguage;
  status: DemoGuideStatus;
  createdAt: string;
  visits: number;
  clicks: number;
  sales: number;
  lifetime: Money;
  pending: Money;
  available: Money;
  paidOut?: Money;
  reversed?: Money;
  phone?: string;
  payoutMethod?: string;
  bankAccountName?: string;
  rib?: string;
  verificationCode?: string;
  verificationAttempts?: number;
  verifiedAt?: string;
  approvedAt?: string;
  profileEditStatus?: "locked" | "requested" | "approved";
  profileEditRequestedAt?: string;
  profileEditGrant?: string;
  profileUpdatedAt?: string;
}
export interface DemoOrder {
  id: string;
  shopId: string;
  lineId: string;
  productId: string;
  code: string;
  guideId: string | null;
  amount: Money;
  date: string;
  status: "awaiting_evidence" | "under_review" | "verified" | "rejected";
  commission: Money;
  evidence: string;
  reason: string;
}
export interface DailyTraffic {
  date: string;
  visits: number;
  clicks: number;
  orders: number;
  revenueMinor: number;
  commissionMinor: number;
}
export interface DemoAudit {
  id: string;
  action: string;
  entity: string;
  reason: string;
  date: string;
}

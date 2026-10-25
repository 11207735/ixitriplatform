import { demoGuides } from "@/features/admin/fixtures";
import { catalogProducts } from "@/features/products/catalog";
import type { GuideWalletSummary, Money } from "@/domain/types";
import type {
  GuideProfile,
  GuideDashboardMetrics,
  GuideCommissionTransaction,
  GuideProductCatalogItem,
  GuidePayoutRequest,
} from "./types";
const source = demoGuides[0];
const usd = (amountMinor: number): Money => ({ amountMinor, currency: "USD" });
export const partnerProfile: GuideProfile = {
  id: source.id,
  name: source.name.replace(" · Demo", ""),
  email: source.email,
  phone: "+212 600 000 000 · sample",
  city: source.city,
  status: source.status,
  preferredLanguage: source.language,
  referralCode: source.code,
  promoCode: source.code,
  createdAt: source.createdAt,
  payout: {
    method: "bank_transfer",
    providerLabel: "Demo Moroccan Bank",
    accountHolder: "Abdelilah · sample",
    maskedIdentifier: "•••• •••• DEMO",
    dataMode: "demo",
  },
};
export const partnerMetrics: GuideDashboardMetrics = {
  dataMode: "demo",
  totalVisits: source.visits,
  outboundClicks: source.clicks,
  verifiedSales: source.sales,
  currentUnpaid: usd(8400),
  lifetimeEarnings: source.lifetime,
};
export const partnerWallet: GuideWalletSummary = {
  guideId: source.id,
  currency: "USD",
  pendingMinor: source.pending.amountMinor,
  availableMinor: source.available.amountMinor,
  lifetimeEarnedMinor: source.lifetime.amountMinor,
  payoutRequestedMinor: 0,
  paidOutMinor: 8400,
  reversedMinor: 0,
};
export const guideCatalog: GuideProductCatalogItem[] = catalogProducts.map(
  (product) => ({ product, couponStatus: "unverified" }),
);
export const partnerTransactions: GuideCommissionTransaction[] = [
  {
    id: "DEMO-GC001",
    date: "2026-10-09",
    productId: "IX-P101",
    etsyOrderReference: "DEMO-80131",
    commission: usd(300),
    status: "pending",
  },
  {
    id: "DEMO-GC002",
    date: "2026-10-07",
    productId: "IX-P002",
    etsyOrderReference: "DEMO-80122",
    commission: usd(500),
    status: "pending",
  },
  {
    id: "DEMO-GC003",
    date: "2026-09-28",
    productId: "IX-P001",
    etsyOrderReference: "DEMO-80110",
    commission: usd(300),
    status: "available",
  },
  {
    id: "DEMO-GC004",
    date: "2026-09-25",
    productId: "IX-P102",
    etsyOrderReference: "DEMO-80102",
    commission: usd(500),
    status: "available",
  },
  {
    id: "DEMO-GC005",
    date: "2026-09-12",
    productId: "IX-P101",
    etsyOrderReference: "DEMO-80095",
    commission: usd(300),
    status: "reversed",
  },
  {
    id: "DEMO-GC006",
    date: "2026-09-03",
    productId: "IX-P002",
    etsyOrderReference: "DEMO-80082",
    commission: usd(500),
    status: "paid",
  },
];
/** Standalone history illustrations; not the complete ledger behind the summary. */
export const partnerPayouts: GuidePayoutRequest[] = [
  {
    id: "DEMO-GP001",
    guideId: source.id,
    amount: usd(3200),
    requestedAt: "2026-09-30",
    status: "paid",
  },
];
export const partnerTraffic = Array.from({ length: 90 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 6, 13 + i)).toISOString().slice(0, 10),
  visits: Math.round(20 + Math.sin(i * 0.43) * 10 + (i % 6) * 3),
  clicks: Math.round(8 + Math.sin(i * 0.43) * 4 + (i % 5)),
}));

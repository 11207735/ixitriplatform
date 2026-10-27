import type {
  AdminGuide,
  DemoAudit,
  DemoOrder,
  DailyTraffic,
} from "@/features/admin/types";
const usd = (amountMinor: number) => ({ amountMinor, currency: "USD" });
export { catalogProducts as demoProducts } from "./catalog";
export const demoGuides: AdminGuide[] = [
  {
    id: "IX-G001",
    name: "Abdelilah · Demo",
    email: "abdelilah@example.com",
    city: "Marrakech",
    code: "GUIDE_ABDE",
    language: "FR",
    status: "approved",
    createdAt: "2026-08-02",
    visits: 3248,
    clicks: 1397,
    sales: 42,
    lifetime: usd(16800),
    pending: usd(3600),
    available: usd(4800),
  },
  {
    id: "IX-G002",
    name: "Salma · Demo",
    email: "salma@example.com",
    city: "Fès",
    code: "GUIDE_SALMA",
    language: "EN",
    status: "approved",
    createdAt: "2026-08-12",
    visits: 2180,
    clicks: 864,
    sales: 28,
    lifetime: usd(11200),
    pending: usd(2400),
    available: usd(4000),
  },
  {
    id: "IX-G003",
    name: "Youssef · Demo",
    verificationCode: "482159",
    email: "youssef@example.com",
    city: "Essaouira",
    code: "GUIDE_YOUSSEF",
    language: "ES",
    status: "pending",
    createdAt: "2026-10-04",
    visits: 0,
    clicks: 0,
    sales: 0,
    lifetime: usd(0),
    pending: usd(0),
    available: usd(0),
  },
  {
    id: "IX-G004",
    name: "Lina · Demo",
    email: "lina@example.com",
    city: "Rabat",
    code: "GUIDE_LINA",
    language: "FR",
    status: "suspended",
    createdAt: "2026-08-24",
    visits: 1290,
    clicks: 403,
    sales: 12,
    lifetime: usd(4800),
    paidOut: usd(4000),
    reversed: usd(800),
    pending: usd(0),
    available: usd(0),
  },
];
export const demoOrders: DemoOrder[] = [
  {
    id: "DEMO-80124",
    shopId: "DEMO-SHOP-01",
    lineId: "DEMO-LINE-001",
    productId: "IX-P001",
    code: "GUIDE_ABDE",
    guideId: "IX-G001",
    amount: usd(1200),
    date: "2026-10-10",
    status: "awaiting_evidence",
    commission: usd(300),
    evidence: "No authentic evidence attached",
    reason: "Awaiting shop ownership and receipt validation.",
  },
  {
    id: "DEMO-80123",
    shopId: "DEMO-SHOP-01",
    lineId: "DEMO-LINE-002",
    productId: "IX-P002",
    code: "GUIDE_SALMA",
    guideId: "IX-G002",
    amount: usd(1800),
    date: "2026-10-09",
    status: "under_review",
    commission: usd(500),
    evidence: "Synthetic receipt fixture — not authentic Etsy evidence",
    reason: "Sample review: validate applied coupon and product eligibility.",
  },
  {
    id: "DEMO-80122",
    shopId: "DEMO-SHOP-01",
    lineId: "DEMO-LINE-003",
    productId: "IX-P003",
    code: "GUIDE_ABDE",
    guideId: "IX-G001",
    amount: usd(1000),
    date: "2026-10-08",
    status: "verified",
    commission: usd(300),
    evidence: "Illustrative verified state only — no real order",
    reason: "Synthetic historical attribution; no ledger entry was created.",
  },
  {
    id: "DEMO-80121",
    shopId: "DEMO-SHOP-01",
    lineId: "DEMO-LINE-004",
    productId: "IX-P002",
    code: "UNKNOWN_CODE",
    guideId: null,
    amount: usd(1800),
    date: "2026-10-07",
    status: "rejected",
    commission: usd(0),
    evidence: "Missing coupon provenance",
    reason: "Illustrative rejection: unknown guide code and missing evidence.",
  },
];
/** Deterministic illustrative series, not a connection to traffic or Etsy. */
export const traffic: DailyTraffic[] = Array.from({ length: 180 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 3, 14 + i)).toISOString().slice(0, 10);
  const visits = Math.round(
    270 + i * 1.4 + Math.sin(i * 0.65) * 70 + (i % 7) * 12,
  );
  const clicks = Math.round(visits * (0.34 + (i % 5) * 0.02));
  const orders = 3 + (i % 7);
  return {
    date,
    visits,
    clicks,
    orders,
    revenueMinor: orders * 1400,
    commissionMinor: orders * 400,
  };
});
export const demoAudit: DemoAudit[] = [
  {
    id: "DEMO-A003",
    action: "Attribution review",
    entity: "DEMO-80123",
    reason: "Synthetic review opened; coupon evidence outstanding.",
    date: "2026-10-09",
  },
  {
    id: "DEMO-A002",
    action: "Guide approved",
    entity: "IX-G002",
    reason: "Synthetic onboarding approval; code permanently assigned.",
    date: "2026-08-12",
  },
  {
    id: "DEMO-A001",
    action: "Product configured",
    entity: "IX-P001",
    reason: "Synthetic initial product configuration.",
    date: "2026-08-02",
  },
];
export function rangeData(days: number) {
  return traffic.slice(-days);
}
export function previousData(days: number) {
  return traffic.slice(-2 * days, -days);
}
export function metrics(days: number) {
  const sum = (rows: DailyTraffic[]) =>
    rows.reduce(
      (s, r) => ({
        visits: s.visits + r.visits,
        clicks: s.clicks + r.clicks,
        orders: s.orders + r.orders,
        revenueMinor: s.revenueMinor + r.revenueMinor,
        commissionMinor: s.commissionMinor + r.commissionMinor,
      }),
      { visits: 0, clicks: 0, orders: 0, revenueMinor: 0, commissionMinor: 0 },
    );
  return { current: sum(rangeData(days)), previous: sum(previousData(days)) };
}

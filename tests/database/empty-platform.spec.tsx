import { test, expect } from "@playwright/test";
import { renderToStaticMarkup } from "react-dom/server";
import { createJiti } from "jiti";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
// Static render tests do not run a bundler; CSS modules have no rendering behavior here.
createRequire(import.meta.url).extensions[".css"] = (module) => {
  module.exports = {};
};
// Load TSX through the Next toolchain's loader so Node can resolve Next's CommonJS exports.
const require = createJiti(import.meta.url, {
  jsx: { runtime: "automatic" },
  fsCache: false,
  alias: { "@": join(process.cwd(), "src") },
});
const { initialPlatformState } =
  require("../../src/features/platform/initial-state.ts") as typeof import("../../src/features/platform/initial-state");
const { initialPlatformState: samples } =
  require("../fixtures/platform.ts") as typeof import("../fixtures/platform");
const { GuidePlatformContext } =
  require("../../src/features/platform/guide-context.tsx") as typeof import("../../src/features/platform/guide-context");
const { AdminProvider } =
  require("../../src/features/admin/admin-context.tsx") as typeof import("../../src/features/admin/admin-context");
const { Overview } =
  require("../../src/features/admin/views/overview.tsx") as typeof import("../../src/features/admin/views/overview");
const { OrdersView } =
  require("../../src/features/admin/views/orders.tsx") as typeof import("../../src/features/admin/views/orders");
const { AnalyticsView } =
  require("../../src/features/admin/views/analytics.tsx") as typeof import("../../src/features/admin/views/analytics");
const { FinancialView } =
  require("../../src/features/admin/views/finances.tsx") as typeof import("../../src/features/admin/views/finances");
const { ProductsView } =
  require("../../src/features/admin/views/products.tsx") as typeof import("../../src/features/admin/views/products");
const { GuidesView } =
  require("../../src/features/admin/views/guides.tsx") as typeof import("../../src/features/admin/views/guides");
const { GuideWalletsView } =
  require("../../src/features/admin/views/guide-wallets.tsx") as typeof import("../../src/features/admin/views/guide-wallets");
const { GuideShopsView } =
  require("../../src/features/admin/views/shop-management.tsx") as typeof import("../../src/features/admin/views/shop-management");
const { GuideOverview } =
  require("../../src/features/guides/views/overview.tsx") as typeof import("../../src/features/guides/views/overview");
const { periodSales, dailySales, moneyTotals, walletTotals } =
  require("../../src/features/platform/reporting.ts") as typeof import("../../src/features/platform/reporting");
const { confirmationTotals } =
  require("../../src/features/platform/guide-progress.ts") as typeof import("../../src/features/platform/guide-progress");
import type { PlatformState } from "../../src/features/platform/store";

function render(component: React.ReactNode, state = initialPlatformState) {
  return renderToStaticMarkup(
    <GuidePlatformContext.Provider value={state}>
      <AdminProvider>{component}</AdminProvider>
    </GuidePlatformContext.Provider>,
  );
}

test("empty production state renders orders, overview, analytics and commissions without sample data", () => {
  expect(initialPlatformState.products).toEqual([]);
  expect(initialPlatformState.guides).toEqual([]);
  expect(initialPlatformState.transfers).toEqual([]);
  expect(initialPlatformState.shops).toEqual({});
  expect(initialPlatformState.audit).toEqual([]);
  const overview = render(<Overview />);
  expect(overview).toContain("No sales recorded");
  expect(overview).toContain("No tracking data available");
  expect(overview).toContain("$0.00");
  expect(render(<OrdersView />)).toContain("No Etsy orders recorded yet");
  expect(render(<ProductsView />)).toContain("No products yet");
  expect(render(<GuidesView />)).toContain("No guides yet");
  expect(render(<GuideWalletsView />)).toContain("No guide wallets yet");
  for (const component of [
    <Overview key="Overview" />,
    <OrdersView key="OrdersView" />,
    <FinancialView key="FinancialView" />,
    <ProductsView key="ProductsView" />,
    <GuidesView key="GuidesView" />,
    <GuideWalletsView key="GuideWalletsView" />,
    <GuideShopsView key="GuideShopsView" />,
    <AnalyticsView key="reports" kind="reports" />,
  ]) {
    const html = render(component);
    expect(html).not.toMatch(
      /DEMO-|16,093|6,122|\$724|Demo workspace|illustrative demo records|IX-P101/,
    );
    expect(html).not.toContain("NaN");
  }
});

test("recorded sale quantities, dates and currencies drive the reports and order rows", () => {
  const state = structuredClone(initialPlatformState);
  state.saleConfirmations = [
    {
      id: "actual-sale-usd",
      guideId: "guide-real",
      promoCode: "GUIDE_REAL",
      quantity: 3,
      unitAmountMinor: 400,
      totalAmountMinor: 1200,
      currency: "USD",
      reference: "ETSY-REAL-1",
      note: "",
      confirmedAt: "2026-10-26T10:00:00Z",
    },
    {
      id: "actual-sale-eur",
      guideId: "guide-real",
      promoCode: "GUIDE_REAL",
      quantity: 2,
      unitAmountMinor: 500,
      totalAmountMinor: 1000,
      currency: "EUR",
      reference: "ETSY-REAL-2",
      note: "",
      confirmedAt: "2026-10-26T11:00:00Z",
    },
    {
      id: "older-sale",
      guideId: "guide-real",
      promoCode: "GUIDE_REAL",
      quantity: 10,
      unitAmountMinor: 500,
      totalAmountMinor: 5000,
      currency: "USD",
      reference: "OLDER",
      note: "",
      confirmedAt: "2026-08-01T11:00:00Z",
    },
  ];
  const sales = periodSales(state, 7, new Date("2026-10-26T12:00:00Z"));
  expect(sales.reduce((sum, sale) => sum + sale.quantity, 0)).toBe(5);
  expect(dailySales(sales)).toEqual([
    {
      id: "2026-10-26-EUR",
      date: "2026-10-26",
      currency: "EUR",
      sales: 2,
      commissionMinor: 1000,
    },
    {
      id: "2026-10-26-USD",
      date: "2026-10-26",
      currency: "USD",
      sales: 3,
      commissionMinor: 1200,
    },
  ]);
  expect(moneyTotals(confirmationTotals(sales))).toBe("$12.00 · €10.00");
  const html = render(<OrdersView />, state);
  expect(html).toContain("ETSY-REAL-1");
  expect(html).toContain("$12.00");
  expect(html).toContain("€10.00");
  expect(html).not.toContain("No orders yet");
  expect(html).not.toContain("verified</span>");
});

test("saved catalog records render with their original title, price and commission", () => {
  const product = {
    ...structuredClone(samples.products[0]),
    id: "IX-P001",
    title: "Marrakech Scrapbook",
    price: { amountMinor: 2300, currency: "USD" },
    commission: { amountMinor: 650, currency: "USD" },
  };
  const state = { ...initialPlatformState, products: [product] };
  const before = structuredClone(state);
  const html = render(<ProductsView />, state);
  expect(html).toContain("Marrakech Scrapbook");
  expect(html).toContain("$23.00");
  expect(html).toContain("$6.50");
  expect(state).toEqual(before);
});

test("a registered guide with no sales sees no sample orders, earnings or traffic counts", () => {
  const guide = {
    ...samples.guides[0],
    id: "IX-G001",
    name: "Registered guide",
    sales: 0,
    visits: 0,
    clicks: 0,
    lifetime: { amountMinor: 0, currency: "USD" },
    pending: { amountMinor: 0, currency: "USD" },
    available: { amountMinor: 0, currency: "USD" },
  };
  const state = {
    ...initialPlatformState,
    guides: [guide],
    selectedGuide: guide.id,
  };
  const html = render(<GuideOverview />, state);
  expect(html).toContain("$0.00");
  expect(html).toContain("No tracking data available");
  expect(html).not.toMatch(/DEMO-|\$4\.00|sample activity|Verified Sales/);
  expect(walletTotals(state, "pending")).toEqual([
    { currency: "USD", amountMinor: 0 },
  ]);
});

test("legacy browser workspace cannot seed or upload records to a revision-one server", async () => {
  const originalWindow = globalThis.window;
  const originalStorage = globalThis.localStorage;
  const originalFetch = globalThis.fetch;
  const legacy = JSON.stringify(samples);
  const storage = new Map([["ixitri-platform-demo-v1", legacy]]);
  const requests: string[] = [];
  let snapshot = { revision: 1, state: structuredClone(initialPlatformState) };
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { addEventListener() {}, removeEventListener() {} },
  });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    },
  });
  globalThis.fetch = async (_input, options) => {
    requests.push(options?.method ?? "GET");
    return Response.json(snapshot);
  };
  const {
    connectSharedAdmin,
    flushSharedAdmin,
    updatePlatform,
    refreshSharedAdmin,
  } =
    require("../../src/features/platform/store.ts") as typeof import("../../src/features/platform/store");
  const disconnect = connectSharedAdmin();
  try {
    await expect.poll(() => requests.length).toBe(1);
    await flushSharedAdmin();
    expect(requests).toEqual(["GET"]);
    let current: PlatformState | undefined;
    updatePlatform((state) => {
      current = state;
      return state;
    });
    expect(current?.guides).toEqual([]);
    expect(current?.products).toEqual([]);
    // The explicit no-op edit above may save, but it must contain server data only.
    globalThis.fetch = async (_input, options) => {
      requests.push(options?.method ?? "GET");
      if (options?.method === "PUT") {
        const body = JSON.parse(String(options.body));
        expect(body.state.guides).toEqual([]);
        expect(body.state.products).toEqual([]);
        expect(body.state.transfers).toEqual([]);
        snapshot = { revision: 2, state: body.state };
        return Response.json({ revision: 2 });
      }
      return Response.json(snapshot);
    };
    await flushSharedAdmin();
    await refreshSharedAdmin();
    expect(storage.get("ixitri-platform-demo-v1")).toBe(legacy);
  } finally {
    disconnect();
    globalThis.fetch = originalFetch;
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: originalWindow,
    });
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: originalStorage,
    });
  }
});

test("production source cannot import test fixtures or ship synthetic order IDs", () => {
  function inspect(directory: string) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) inspect(path);
      else if (/\.tsx?$/.test(path)) {
        const source = readFileSync(path, "utf8");
        expect(source, path).not.toMatch(
          /from\s+["'][^"']*(?:fixtures|guide-shop-defaults|transfer-fixtures)["']/,
        );
        expect(source, path).not.toMatch(/DEMO-80124|16,093|6,122/);
      }
    }
  }
  inspect("src");
});

test("admin refresh coalesces overlapping requests and accepts bodyless 304 responses", async () => {
  const originalWindow = globalThis.window;
  const originalFetch = globalThis.fetch;
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { addEventListener() {}, removeEventListener() {} },
  });
  let resolveInitial!: (response: Response) => void;
  const requests: RequestInit[] = [];
  globalThis.fetch = async (_input, options) => {
    requests.push(options ?? {});
    if (requests.length === 1)
      return new Promise<Response>((resolve) => {
        resolveInitial = resolve;
      });
    return new Response(null, { status: 304 });
  };
  const { connectSharedAdmin, refreshSharedAdmin } =
    require("../../src/features/platform/store.ts") as typeof import("../../src/features/platform/store");
  const disconnect = connectSharedAdmin();
  try {
    await Promise.all([refreshSharedAdmin(), refreshSharedAdmin()]);
    expect(requests).toHaveLength(1);
    resolveInitial(
      Response.json({ revision: 42, state: initialPlatformState }),
    );
    await new Promise<void>((resolve) => setImmediate(resolve));
    await refreshSharedAdmin();
    expect(new Headers(requests[1].headers).get("If-None-Match")).toBe(
      '"admin-42"',
    );
    await refreshSharedAdmin();
    expect(requests).toHaveLength(3);
  } finally {
    disconnect();
    globalThis.fetch = originalFetch;
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: originalWindow,
    });
  }
});

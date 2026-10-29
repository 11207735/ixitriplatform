import { test, expect, type APIRequestContext } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { initialPlatformState } from "../fixtures/platform";
import { openGuide } from "./guide-auth-helpers";
import { shopCopy } from "../../src/features/storefront/shop-copy";

const origin = "http://127.0.0.1:3101";
const headers = { Origin: origin };
const code = "GUIDE_ABDE";
const endpoint = `/api/storefront/${code}/engagement`;
const listing =
  "https://www.etsy.com/listing/1234567890/preserved?ref=share&key=a%2Bb#details";
const snapshot = async (client: APIRequestContext) =>
  (await client.get("/api/admin/platform")).json();

test.beforeEach(async ({ request }) => {
  expect(
    (
      await request.post("/api/admin/session", {
        headers,
        data: { password: "ixitri-test-admin-password-only" },
      })
    ).status(),
  ).toBe(200);
  const current = await snapshot(request);
  const state = structuredClone(initialPlatformState);
  state.guides.forEach((guide) => {
    guide.visits = 0;
    guide.clicks = 0;
  });
  state.products[0].etsyListingId = "1234567890";
  state.products[0].etsyUrl = listing;
  state.products[0].translations = {
    EN: {
      title: "Morocco Scrapbook",
      description: "Saved English product description.",
      subtitle: "Digital download",
    },
    FR: {
      title: "Album de souvenirs du Maroc",
      description: "Description française enregistrée pour ce produit.",
      subtitle: "Téléchargement numérique",
    },
    ES: {
      title: "Álbum de recuerdos de Marruecos",
      description: "Descripción en español guardada para este producto.",
      subtitle: "Descarga digital",
    },
  };
  expect(
    (
      await request.put("/api/admin/platform", {
        headers,
        data: { revision: current.revision, state },
      })
    ).status(),
  ).toBe(200);
});

for (const mobile of [false, true]) {
  test(`customer Likes persist, deduplicate concurrent writes, toggle, and affect only the correct public counter (${mobile ? "mobile" : "desktop"})`, async ({
    browser,
    request,
  }) => {
    const visitor = await browser.newContext({
      baseURL: origin,
      ...(mobile
        ? {
            viewport: { width: 390, height: 844 },
            isMobile: true,
            hasTouch: true,
          }
        : {}),
    });
    const second = await browser.newContext({ baseURL: origin });
    try {
      const before = await snapshot(request);
      const page = await visitor.newPage();
      await page.goto(`/r/${code}?lang=en`);
      const initial = await (await visitor.request.get(endpoint)).json();
      const observer = await second.newPage();
      await observer.goto(`/r/${code}?lang=en`);
      await expect(
        observer.getByRole("button", { name: "Like", exact: true }),
      ).toBeEnabled();
      const button = page.getByRole("button", { name: "Like", exact: true });
      await expect(button).toBeEnabled();
      await page.bringToFront();
      await button.click();
      await expect(
        page.getByRole("button", { name: "Liked", exact: true }),
      ).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator(".ix-profile-stats strong").first()).toHaveText(
        new Intl.NumberFormat("en", {
          notation: "compact",
          maximumFractionDigits: 1,
        }).format(845 + initial.likes),
      );
      const afterClick = await (await visitor.request.get(endpoint)).json();
      expect(afterClick.likes).toBe(initial.likes + 1);
      await observer.bringToFront();
      await expect(
        observer.locator(".ix-profile-stats strong").first(),
      ).toHaveText(String(845 + initial.likes), { timeout: 9000 });
      await expect(
        observer.getByRole("button", { name: "Like", exact: true }),
      ).toHaveAttribute("aria-pressed", "false");
      const outcomes = await Promise.all(
        Array.from({ length: 4 }, () =>
          visitor.request.put(endpoint, {
            headers,
            data: { liked: true, token: afterClick.token },
          }),
        ),
      );
      expect(outcomes.every((response) => response.status() === 200)).toBe(
        true,
      );
      expect((await (await visitor.request.get(endpoint)).json()).likes).toBe(
        initial.likes + 1,
      );
      const other = await (
        await visitor.request.get("/api/storefront/GUIDE_SALMA/engagement")
      ).json();
      expect(other.liked).toBe(false);
      const separate = await (await second.request.get(endpoint)).json();
      expect(separate.likes).toBe(initial.likes + 1);
      expect(separate.liked).toBe(false);
      await page.bringToFront();
      await page.reload();
      const liked = page.getByRole("button", { name: "Liked", exact: true });
      await expect(liked).toBeEnabled();
      await liked.click();
      await expect(
        page.getByRole("button", { name: "Like", exact: true }),
      ).toHaveAttribute("aria-pressed", "false");
      expect((await (await visitor.request.get(endpoint)).json()).likes).toBe(
        initial.likes,
      );
      await observer.bringToFront();
      await expect(
        observer.locator(".ix-profile-stats strong").first(),
      ).toHaveText(String(844 + initial.likes), { timeout: 9000 });
      expect(await snapshot(request)).toEqual(before);
      const totals = await (await request.get("/api/admin/traffic")).json();
      expect(totals.visits).toBeLessThan(1200);
      expect(totals).not.toHaveProperty("likes");
      expect(await visitor.cookies()).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            name: "ixitri-shop-visitor",
            httpOnly: true,
            sameSite: "Lax",
          }),
        ]),
      );
    } finally {
      await visitor.close();
      await second.close();
    }
  });
}

test("a first customer Like refreshes a token after concurrent initialization replaces the visitor cookie", async ({
  browser,
  request,
}) => {
  const visitor = await browser.newContext({ baseURL: origin });
  try {
    const before = await snapshot(request);
    const page = await visitor.newPage();
    await page.goto(`/r/${code}?lang=en`);
    const button = page.getByRole("button", { name: "Like", exact: true });
    await expect(button).toBeEnabled();
    let writing = false;
    await page.route(`**/api/storefront/${code}/engagement`, (route) => {
      if (route.request().method() === "PUT") writing = true;
      // Keep the UI's original token until the deliberate customer click.
      return writing ? route.continue() : route.abort();
    });
    await visitor.clearCookies({ name: "ixitri-shop-visitor" });
    const initialized = await (await visitor.request.get(endpoint)).json();
    const writes: number[] = [];
    page.on("response", (response) => {
      if (
        response.url().endsWith("/engagement") &&
        response.request().method() === "PUT"
      )
        writes.push(response.status());
    });
    await button.click();
    await expect(
      page.getByRole("button", { name: "Liked", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(writes).toEqual([403, 200]);
    const saved = await (await visitor.request.get(endpoint)).json();
    expect(saved.likes).toBe(initialized.likes + 1);
    expect(saved.liked).toBe(true);
    await page.reload();
    await expect(
      page.getByRole("button", { name: "Liked", exact: true }),
    ).toBeEnabled();
    expect((await (await visitor.request.get(endpoint)).json()).likes).toBe(
      saved.likes,
    );
    expect(await snapshot(request)).toEqual(before);
  } finally {
    await visitor.close();
  }
});

test("Admin and guide browsing cannot create visits, Etsy clicks or Likes; speculative and forged requests are rejected", async ({
  browser,
  request,
}) => {
  const guide = await browser.newContext({ baseURL: origin });
  const visitor = await browser.newContext({ baseURL: origin });
  try {
    await openGuide(await guide.newPage(), request, "IX-G001");
    const before = await (await guide.request.get("/api/guide/metrics")).json();
    const beforeState = await snapshot(request);
    const beforeTraffic = await (
      await request.get("/api/admin/traffic")
    ).json();
    const engagement = await (await visitor.request.get(endpoint)).json();
    const data = { liked: true, token: engagement.token };
    for (const client of [request, guide.request]) {
      for (const shopCode of [code, "GUIDE_SALMA"]) {
        const engagementPath = `/api/storefront/${shopCode}/engagement`;
        expect((await (await client.get(engagementPath)).json()).canLike).toBe(
          false,
        );
        expect(
          (await client.put(engagementPath, { headers, data })).status(),
        ).toBe(403);
        expect(
          (
            await client.post(`/api/storefront/${shopCode}/visit`, {
              headers,
              data: { eventId: randomUUID() },
            })
          ).status(),
        ).toBe(204);
        const out = await client.get(
          `/out/${beforeState.state.products[0].id}?ref=${shopCode}`,
          { headers: { Accept: "text/html" }, maxRedirects: 0 },
        );
        expect(out.status()).toBe(307);
        expect(out.headers().location).toBe(listing);
        expect(out.headers()["x-ixitri-tracking"]).toBe("not-recorded");
      }
    }
    const speculative: Record<string, string>[] = [
      { Purpose: "prefetch" },
      { RSC: "1" },
      { "User-Agent": "Googlebot" },
    ];
    for (const extra of speculative) {
      expect(
        (
          await visitor.request.put(endpoint, {
            headers: { ...headers, ...extra },
            data,
          })
        ).status(),
      ).toBe(403);
    }
    expect(
      (
        await visitor.request.put(endpoint, {
          headers: { Origin: "https://evil.example" },
          data,
        })
      ).status(),
    ).toBe(403);
    expect(
      (
        await visitor.request.put(endpoint, {
          headers,
          data: { ...data, token: "forged" },
        })
      ).status(),
    ).toBe(403);
    expect(
      (
        await visitor.request.put(endpoint, {
          headers,
          data: { ...data, liked: -1 },
        })
      ).status(),
    ).toBe(400);
    expect(
      (
        await visitor.request.post(
          `/api/storefront/${code}/visit?_rsc=background`,
          { headers, data: { eventId: randomUUID() } },
        )
      ).status(),
    ).toBe(204);
    expect(
      await (await guide.request.get("/api/guide/metrics")).json(),
    ).toEqual(before);
    expect(await snapshot(request)).toEqual(beforeState);
    expect(await (await request.get("/api/admin/traffic")).json()).toEqual(
      beforeTraffic,
    );
    expect((await (await visitor.request.get(endpoint)).json()).likes).toBe(
      engagement.likes,
    );
  } finally {
    await guide.close();
    await visitor.close();
  }
});

test("authenticated Admin and guide shop pages disable Likes and exclude openings on their own and other shops", async ({
  browser,
  request,
}) => {
  const admin = await browser.newContext({
    baseURL: origin,
    storageState: await request.storageState(),
  });
  const owner = await browser.newContext({ baseURL: origin });
  try {
    const guide = await owner.newPage();
    await openGuide(guide, request, "IX-G001");
    const preview = await admin.newPage();
    const before = await (await request.get("/api/admin/traffic")).json();
    for (const page of [preview, guide]) {
      for (const shopCode of [code, "GUIDE_SALMA"]) {
        const visit = page.waitForResponse(
          (response) =>
            response.url().endsWith("/visit") &&
            response.request().method() === "POST",
        );
        const engagement = page.waitForResponse((response) =>
          response.url().endsWith("/engagement"),
        );
        await page.goto(`/r/${shopCode}?lang=en`);
        expect((await visit).status()).toBe(204);
        expect((await (await engagement).json()).canLike).toBe(false);
        await expect(
          page.getByRole("button", { name: "Like", exact: true }),
        ).toBeDisabled();
      }
    }
    expect(await (await request.get("/api/admin/traffic")).json()).toEqual(
      before,
    );
  } finally {
    await admin.close();
    await owner.close();
  }
});

for (const locale of ["en", "fr", "es"] as const) {
  test(`${locale} storefront, FAQ, purchasing and saved content fit mobile and desktop with the same guide and product`, async ({
    browser,
    request,
  }) => {
    const visitor = await browser.newContext({
      baseURL: origin,
      permissions: ["clipboard-read", "clipboard-write"],
    });
    try {
      const state = (await snapshot(request)).state;
      const product = state.products[0];
      const translated = product.translations[locale.toUpperCase()];
      const ui = shopCopy[locale];
      const page = await visitor.newPage();
      for (const width of [320, 375, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: width < 768 ? 844 : 1000 });
        const beforeVisit = await (await visitor.request.get(endpoint)).json();
        const visit = page.waitForResponse(
          (response) =>
            response.url().endsWith("/visit") &&
            response.request().method() === "POST",
        );
        await page.goto(`/r/${code}?product=${product.id}&lang=${locale}`);
        expect((await visit).status()).toBe(204);
        const recorded = await (await visitor.request.get(endpoint)).json();
        expect(recorded.visits).toBe(beforeVisit.visits + 1);
        const format = new Intl.NumberFormat(locale, {
          notation: "compact",
          maximumFractionDigits: 1,
        });
        await expect(
          page.locator(".ix-profile-stats strong").first(),
        ).toHaveText(format.format(844 + recorded.likes));
        await expect(
          page.locator(".ix-profile-stats strong").nth(1),
        ).toHaveText(format.format(1200 + recorded.visits));
        await expect(page.locator(".ix-profile-stats span")).toHaveText([
          ui.likes,
          ui.views,
        ]);
        await expect(page.locator(".ix-profile-bio")).toHaveText(ui.defaultBio);
        await expect(
          page.getByTestId("featured-product").getByRole("heading"),
        ).toHaveText(translated.title);
        await expect(page.locator(".ix-buy").first()).toContainText(ui.buy);
        await expect(page.locator(".ix-promo")).toContainText(ui.promo);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        const overflow = await page
          .locator(".ix-profile-actions button, .ix-buy, .ix-promo")
          .evaluateAll((elements) =>
            elements
              .filter((el) => el.scrollWidth > el.clientWidth + 1)
              .map((el) => el.textContent),
          );
        expect(overflow).toEqual([]);
        if (width === 390)
          await page.screenshot({
            path: `test-results/localized-shop-${locale}-390.png`,
            fullPage: true,
          });
        await page.locator(".ix-buy").first().click();
        await expect(page.locator(".ix-product-etsy")).toBeInViewport();
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        const detailOverflow = await page
          .locator(".ix-product-etsy, .ix-product-features > div")
          .evaluateAll((elements) =>
            elements
              .filter((el) => el.scrollWidth > el.clientWidth + 1)
              .map((el) => el.textContent),
          );
        expect(detailOverflow).toEqual([]);
        if (width === 390)
          await page.screenshot({
            path: `test-results/localized-product-${locale}-390.png`,
            fullPage: true,
          });
        await page.getByRole("button", { name: ui.back, exact: true }).click();
      }
      await page
        .getByRole("button", { name: ui.help, exact: true })
        .first()
        .click();
      await expect(page.getByText(ui.faqPromo, { exact: true })).toBeVisible();
      await expect(page.locator("textarea")).toHaveAttribute(
        "placeholder",
        ui.requestPlaceholder,
      );
      await page.getByRole("button", { name: ui.close, exact: true }).click();
      await page.locator(".ix-promo").click();
      await expect(page.locator(".ix-promo")).toContainText(ui.copied);
      await page.locator(".ix-buy").first().click();
      await expect(page.locator(".ix-product-copy h1")).toHaveText(
        translated.title,
      );
      await expect(page.locator(".ix-product-copy > p")).toHaveText(
        translated.description,
      );
      await expect(page.locator(".ix-product-etsy")).toHaveText(
        new RegExp(ui.buyEtsy),
      );
      await expect(page.locator(".ix-product-etsy")).toHaveAttribute(
        "href",
        `/out/${product.id}?ref=${code}&lang=${locale}`,
      );
      await page.getByRole("button", { name: ui.back, exact: true }).click();
      await page
        .getByRole("button", { name: ui.language, exact: true })
        .click();
      const select = page.getByRole("combobox", { name: ui.language });
      expect(
        await select
          .locator("option")
          .evaluateAll((items) =>
            items.map((item) => (item as HTMLOptionElement).value),
          ),
      ).toEqual(["en", "fr", "es"]);
      const next = locale === "fr" ? "es" : "fr";
      await select.selectOption(next);
      await expect(page.locator(".ix-profile-bio")).toHaveText(
        shopCopy[next].defaultBio,
      );
      const url = new URL(page.url());
      expect(url.pathname).toBe(`/r/${code}`);
      expect(url.searchParams.get("product")).toBe(product.id);
      expect(url.searchParams.get("lang")).toBe(next);
    } finally {
      await visitor.close();
    }
  });
}

test("guide descriptions save independently in EN, FR and ES without changing identity or financial records", async ({
  browser,
  request,
}) => {
  const owner = await browser.newContext({ baseURL: origin });
  const visitor = await browser.newContext({ baseURL: origin });
  try {
    const guide = await owner.newPage();
    await openGuide(guide, request, "IX-G001");
    const before = await snapshot(request);
    await guide.goto("/guide/profile");
    const descriptions = {
      EN: "My saved English shop description",
      FR: "Ma description de boutique enregistrée",
      ES: "Mi descripción de tienda guardada",
    };
    for (const language of ["EN", "FR", "ES"] as const)
      await guide
        .getByLabel(`Shop description (${language})`, { exact: true })
        .fill(descriptions[language]);
    await guide
      .getByRole("button", { name: "Save shop profile", exact: true })
      .click();
    await expect(guide.getByRole("status")).toContainText(
      "Your changes are live.",
    );
    const shop = await visitor.newPage();
    for (const locale of ["en", "fr", "es"] as const) {
      await shop.goto(`/r/${code}?lang=${locale}`);
      await expect(shop.locator(".ix-profile-bio")).toHaveText(
        descriptions[locale.toUpperCase() as "EN" | "FR" | "ES"],
      );
    }
    const after = await snapshot(request);
    expect(after.state.products).toEqual(before.state.products);
    expect(after.state.transfers).toEqual(before.state.transfers);
    expect(after.state.saleConfirmations).toEqual(
      before.state.saleConfirmations,
    );
    expect(after.state.guides[0]).toMatchObject({
      name: before.state.guides[0].name,
      code: before.state.guides[0].code,
      pending: before.state.guides[0].pending,
      bios: descriptions,
    });
    expect(after.state.guides[1]).toEqual(before.state.guides[1]);
  } finally {
    await owner.close();
    await visitor.close();
  }
});

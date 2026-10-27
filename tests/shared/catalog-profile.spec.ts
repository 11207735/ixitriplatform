import { openGuide } from "./guide-auth-helpers";
import { test, expect, type APIRequestContext } from "@playwright/test";
import { initialPlatformState } from "../fixtures/platform";
import {
  normalizeSharedProducts,
  saveSharedProduct,
} from "../../src/features/platform/shared-products";

const origin = "http://127.0.0.1:3101";
const headers = { Origin: origin };
async function login(request: APIRequestContext) {
  expect(
    (
      await request.post("/api/admin/session", {
        headers,
        data: { password: "ixitri-test-admin-password-only" },
      })
    ).status(),
  ).toBe(200);
}
test.beforeEach(async ({ request }) => {
  await login(request);
  const snapshot = await (await request.get("/api/admin/platform")).json();
  expect(
    (
      await request.put("/api/admin/platform", {
        headers,
        data: {
          revision: snapshot.revision,
          state: structuredClone(initialPlatformState),
        },
      })
    ).status(),
  ).toBe(200);
});

test("legacy product copies keep their URLs and follow shared product changes", () => {
  const state = structuredClone(initialPlatformState);
  const source = state.products.find(
    (product) => product.id === "IX-MOROCCO-SCRAPBOOK",
  )!;
  state.products.push({
    ...source,
    id: "LEGACY-COPY",
    shopOwner: "IX-G001",
    slug: "legacy-copy",
    price: { ...source.price, amountMinor: 999 },
  });
  // This test models a legacy per-guide shop before shared-shop consolidation.
  state.shops["IX-G001"] = {
    ...structuredClone(state.shops.platform),
    excludedProductIds: [source.id],
  };
  const linked = normalizeSharedProducts(state);
  expect(
    linked.products.find((product) => product.id === "LEGACY-COPY")
      ?.sourceProductId,
  ).toBe(source.id);
  const updated = saveSharedProduct(linked, {
    ...linked.products.find((product) => product.id === "LEGACY-COPY")!,
    title: "Shared memories",
    price: { currency: "USD", amountMinor: 850 },
  });
  expect(updated.products).toHaveLength(state.products.length);
  for (const id of [source.id, "LEGACY-COPY"])
    expect(updated.products.find((product) => product.id === id)).toMatchObject(
      { title: "Shared memories", price: { amountMinor: 850 } },
    );
  expect(
    updated.products.find((product) => product.id === "LEGACY-COPY")?.slug,
  ).toBe("legacy-copy");
  expect(normalizeSharedProducts(updated)).toBe(updated);
});

test("guides can publish their own shop name and photo while account details stay locked", async ({
  browser,
  request,
}) => {
  const snapshot = await (await request.get("/api/admin/platform")).json();
  snapshot.state.guides[0].name = "Abdelilah Atlas";
  snapshot.state.shops.platform.design = {
    ...snapshot.state.shops.platform.design,
    profileName: "Shared name",
    profileImage: "/marketplace/ixitri-studio.png",
  };
  expect(
    (
      await request.put("/api/admin/platform", {
        headers,
        data: snapshot,
      })
    ).status(),
  ).toBe(200);

  const owner = await browser.newContext({
    baseURL: origin,
    viewport: { width: 390, height: 844 },
  });
  const visitor = await browser.newContext({ baseURL: origin });
  try {
    const guide = await owner.newPage();
    const shop = await visitor.newPage();
    await shop.goto("/r/GUIDE_ABDE?lang=en");
    await expect(shop.getByRole("heading", { level: 1 })).toHaveText(
      "Abdelilah",
    );
    expect(
      (
        await visitor.request.patch("/api/guide/profile", {
          headers,
          data: { shopName: "Unauthorized", profileImage: "" },
        })
      ).status(),
    ).toBe(401);

    await openGuide(guide, request, "IX-G001");
    await guide.goto("/guide/profile");
    await expect(guide.getByLabel("Full Name", { exact: true })).toBeDisabled();
    await expect(guide.getByLabel("Shop Name", { exact: true })).toBeEnabled();
    await expect(
      guide.getByLabel("Shop Name", { exact: true }),
    ).toHaveAttribute("placeholder", "Abdelilah");
    await guide
      .getByLabel("Shop Name", { exact: true })
      .fill("Atlas Travel Studio");
    await guide
      .getByLabel("Upload profile photo", { exact: true })
      .setInputFiles("public/storefront/guides/abdelilah.jpg");
    const preview = guide.getByRole("img", {
      name: "Selected image preview",
      exact: true,
    });
    await expect(preview).toBeVisible();
    const photo = await preview.getAttribute("src");
    expect(photo!.length).toBeGreaterThan(6000);
    await guide
      .getByRole("button", { name: "Save shop profile", exact: true })
      .click();
    await expect(guide.getByRole("status")).toContainText(
      "Your changes are live.",
    );
    await expect(shop.getByRole("heading", { level: 1 })).toHaveText(
      "Atlas Travel Studio",
      { timeout: 10000 },
    );
    await expect(
      shop.getByRole("img", {
        name: "Atlas Travel Studio profile",
        exact: true,
      }),
    ).toHaveAttribute("src", photo!);
    await expect(guide.getByLabel("Full Name", { exact: true })).toBeDisabled();
    expect(
      await guide.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await guide.screenshot({
      path: "test-results/guide-shop-profile-390.png",
      fullPage: true,
    });

    const state = (await (await request.get("/api/admin/platform")).json())
      .state;
    const saved = state.guides.find(
      (item: { id: string }) => item.id === "IX-G001",
    );
    expect(saved).toMatchObject({
      name: "Abdelilah Atlas",
      email: initialPlatformState.guides[0].email,
      shopName: "Atlas Travel Studio",
      profileImage: photo,
    });
    expect(saved.profileEditStatus).not.toBe("approved");
    expect(state.guides[1]).toEqual(initialPlatformState.guides[1]);
    expect(state.shops.platform).toEqual(snapshot.state.shops.platform);
    const publicShop = await (
      await visitor.request.get("/api/storefront/GUIDE_ABDE")
    ).json();
    expect(publicShop.guide.name).toBe("Atlas Travel Studio");
    expect(publicShop.guide.profileImage.src).toBe(photo);
    expect(JSON.stringify(publicShop)).not.toContain("Abdelilah Atlas");
    expect(JSON.stringify(publicShop)).not.toContain(saved.email);
    for (const data of [
      { shopName: "Forged", profileImage: "", name: "Changed identity" },
      { shopName: "Forged", profileImage: "", guideId: "IX-G002" },
      { shopName: "Invalid", profileImage: "javascript:alert(1)" },
      { shopName: "x".repeat(101), profileImage: "" },
    ]) {
      expect(
        (
          await owner.request.patch("/api/guide/profile", { headers, data })
        ).status(),
      ).toBe(400);
    }
    expect(
      (
        await owner.request.patch("/api/guide/profile", {
          headers: { Origin: "https://other.example" },
          data: { shopName: "Forged", profileImage: "" },
        })
      ).status(),
    ).toBe(403);

    await guide.reload();
    await expect(guide.getByLabel("Shop Name", { exact: true })).toHaveValue(
      "Atlas Travel Studio",
    );
    await guide
      .getByRole("link", { name: "Back to dashboard", exact: true })
      .click();
    await guide
      .getByRole("button", { name: "Open guide menu", exact: true })
      .click();
    await expect(guide.locator(".gd-menu-avatar img")).toHaveAttribute(
      "src",
      photo!,
    );
    await guide.keyboard.press("Escape");
    await guide.goto("/guide/profile");
    await guide.getByLabel("Shop Name", { exact: true }).fill("");
    await guide
      .getByRole("button", { name: "Remove uploaded image", exact: true })
      .click();
    await guide
      .getByRole("button", { name: "Save shop profile", exact: true })
      .click();
    await expect(guide.getByRole("status")).toContainText(
      "Your changes are live.",
    );
    await expect(shop.getByRole("heading", { level: 1 })).toHaveText(
      "Abdelilah",
      { timeout: 10000 },
    );
    await guide.reload();
    await expect(guide.getByLabel("Shop Name", { exact: true })).toHaveValue(
      "",
    );
    await expect(
      guide.getByRole("img", { name: "Selected image preview", exact: true }),
    ).toHaveCount(0);
  } finally {
    await owner.close();
    await visitor.close();
  }
});

test("editing a product from a guide shop updates both open guide shops", async ({
  page,
  browser,
  request,
}) => {
  const first = await browser.newContext({
    baseURL: origin,
    viewport: { width: 390, height: 844 },
  });
  const second = await browser.newContext({ baseURL: origin });
  try {
    const one = await first.newPage();
    const two = await second.newPage();
    await one.goto("/r/GUIDE_ABDE?lang=en");
    await two.goto("/r/GUIDE_SALMA?lang=en");
    await login(page.request);
    await page.goto("/admin/guide-shops");
    await page
      .getByRole("button", {
        name: "Edit Morocco Scrapbook Template",
        exact: true,
      })
      .click();
    const form = page.getByRole("dialog");
    await expect(
      form.getByLabel("Internal product ID", { exact: true }),
    ).toHaveValue("IX-MOROCCO-SCRAPBOOK");
    await form
      .getByLabel("Product title", { exact: true })
      .fill("Shared Morocco Memories");
    await form
      .getByLabel("Description", { exact: true })
      .fill(
        "A shared collection of travel memories for every IXITRI guide shop.",
      );
    await form.getByLabel("Normal display price", { exact: true }).fill("8.50");
    await form
      .getByLabel("Product image reference", { exact: true })
      .fill("/storefront/luxury/journals.png");
    await form
      .getByRole("button", { name: "Save product", exact: true })
      .click();
    await expect(page.locator("[data-sync-status=saved]")).toBeVisible();
    for (const shop of [one, two]) {
      await expect(shop.getByTestId("featured-product")).toContainText(
        "Shared Morocco Memories",
        { timeout: 10000 },
      );
      await expect(shop.getByTestId("featured-product")).toContainText("$8.50");
    }
    for (const code of ["GUIDE_ABDE", "GUIDE_SALMA"]) {
      const snapshot = await (
        await request.get(`/api/storefront/${code}`)
      ).json();
      expect(
        snapshot.products.find(
          (product: { id: string }) => product.id === "IX-MOROCCO-SCRAPBOOK",
        ),
      ).toMatchObject({
        title: "Shared Morocco Memories",
        image: { src: "/storefront/luxury/journals.png" },
        displayPrice: { amountMinor: 850 },
      });
    }
    const state = (await (await request.get("/api/admin/platform")).json())
      .state;
    expect(state.products).toHaveLength(initialPlatformState.products.length);
    expect(state.shops.platform.excludedProductIds).not.toContain(
      "IX-MOROCCO-SCRAPBOOK",
    );
  } finally {
    await first.close();
    await second.close();
  }
});

test("the reference-style menu opens a profile locked until Admin grants one edit", async ({
  page,
  browser,
  request,
}) => {
  const visitor = await browser.newContext({
    baseURL: origin,
    viewport: { width: 390, height: 844 },
  });
  try {
    const guide = await visitor.newPage();
    await openGuide(guide, request, "IX-G001");
    await expect(guide.locator(".gd-header .lucide-menu")).toBeVisible();
    await expect(guide.locator(".gd-header .gd-avatar")).toHaveCount(0);
    await guide
      .getByRole("button", { name: "Open guide menu", exact: true })
      .click();
    const menu = guide.getByRole("dialog", {
      name: "Partner navigation",
      exact: true,
    });
    await expect(menu.locator(".gd-menu-profile")).toContainText("Abdelilah");
    await expect(menu.locator(".gd-menu-profile")).not.toContainText(
      "abdelilah@example.com",
    );
    await expect(menu.locator(".gd-menu-profile-meta")).toHaveText(
      "IXITRI Partner | Marrakech Guide",
    );
    await expect(
      menu.getByRole("link", { name: "Profile settings", exact: true }),
    ).toHaveCount(0);
    await expect(menu).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");
    await guide.screenshot({
      path: "docs/previews/guide-profile-menu-390.png",
      fullPage: false,
    });
    await menu.getByRole("link", { name: "Edit Profile", exact: true }).click();
    await expect(guide.getByLabel("Full Name", { exact: true })).toBeDisabled();
    const input = {
      name: "Abdelilah Atlas",
      email: "atlas@example.com",
      city: "Agafay",
      area: "Ourika",
      phone: "+212600123456",
      language: "EN",
      payoutMethod: "bank_transfer",
      bankAccountName: "Abdelilah Atlas",
      rib: "123456789012345678901234",
      editGrant: "forged",
    };
    expect(
      (
        await visitor.request.put("/api/guide/profile", {
          headers,
          data: input,
        })
      ).status(),
    ).toBe(403);
    await guide
      .getByRole("button", { name: "Request edit permission", exact: true })
      .click();
    await expect(
      guide.getByRole("button", {
        name: "Awaiting Admin approval",
        exact: true,
      }),
    ).toBeDisabled();
    await login(page.request);
    await page.goto("/admin/guides");
    const approval = page.locator('[data-profile-request="IX-G001"]');
    await expect(approval).toContainText("abdelilah@example.com");
    await approval
      .getByRole("button", { name: "Approve profile edit", exact: true })
      .click();
    await expect(page.locator("[data-sync-status=saved]")).toBeVisible();
    await guide.evaluate(() =>
      window.dispatchEvent(new Event("ixitri-guide-refresh")),
    );
    await expect(guide.getByLabel("Full Name", { exact: true })).toBeEnabled({
      timeout: 10000,
    });
    const grant = (
      await (await visitor.request.get("/api/guide/workspace")).json()
    ).state.guides[0].profileEditGrant;
    for (const [label, value] of [
      ["Full Name", input.name],
      ["Email", input.email],
      ["City", input.city],
      ["Area Guide", input.area],
      ["WhatsApp Number", input.phone],
      ["Account Holder Name", input.bankAccountName],
      ["RIB", input.rib],
    ])
      await guide.getByLabel(label, { exact: true }).fill(value);
    await guide
      .getByLabel("Preferred Language", { exact: true })
      .selectOption("EN");
    await guide
      .getByRole("button", { name: "Save Changes", exact: true })
      .click();
    await expect(guide.getByLabel("Full Name", { exact: true })).toBeDisabled({
      timeout: 10000,
    });
    await expect(
      guide.getByText(
        "Profile saved. Your changes are live and your profile is locked again.",
        { exact: true },
      ),
    ).toBeVisible();
    expect(
      (
        await visitor.request.put("/api/guide/profile", {
          headers,
          data: { ...input, editGrant: grant },
        })
      ).status(),
    ).toBe(403);
    await guide
      .getByRole("link", { name: "Back to dashboard", exact: true })
      .click();
    await guide
      .getByRole("button", { name: "Open guide menu", exact: true })
      .click();
    await expect(menu.locator(".gd-menu-profile")).toContainText(
      "Abdelilah Atlas",
    );
    await expect(menu.locator(".gd-menu-profile")).not.toContainText(
      "atlas@example.com",
    );
    await expect(menu.locator(".gd-menu-profile-meta")).toContainText(
      "Ourika Guide",
    );
    const state = (await (await request.get("/api/admin/platform")).json())
      .state;
    const saved = state.guides.find(
      (item: { id: string }) => item.id === "IX-G001",
    );
    expect(saved).toMatchObject({
      name: input.name,
      email: input.email,
      city: "Agafay",
      area: "Ourika",
      profileEditStatus: "locked",
      code: "GUIDE_ABDE",
      sales: 42,
      lifetime: initialPlatformState.guides[0].lifetime,
    });
    expect(saved.profileEditGrant).toBeUndefined();
    expect(
      state.guides.find((item: { id: string }) => item.id === "IX-G002"),
    ).toEqual(initialPlatformState.guides[1]);
    const publicShop = await (
      await request.get("/api/storefront/GUIDE_ABDE")
    ).json();
    expect(publicShop.guide.name).toBe("Abdelilah");
    expect(JSON.stringify(publicShop)).not.toContain(input.name);
    expect(JSON.stringify(publicShop)).not.toContain("atlas@example.com");
  } finally {
    await visitor.close();
  }
});

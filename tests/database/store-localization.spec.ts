import { test, expect } from "@playwright/test";
import { shopCopy } from "../../src/features/storefront/shop-copy";
import { categoryLabel } from "../../src/features/storefront/messages";
import { catalogCategories } from "../../src/features/products/catalog";
import {
  localizedBio,
  localizedSubtitle,
} from "../../src/features/storefront/localized-content";
import { parseStoreLocale } from "../../src/features/storefront/rules";
import { validPlatformState } from "../../src/features/platform/validate-state";
import { initialPlatformState } from "../fixtures/platform";
import { saveGuideShopProfile } from "../../src/features/platform/profile-editing";

test("all storefront copy and catalog categories have complete EN, FR and ES dictionaries", () => {
  expect(Object.keys(shopCopy)).toEqual(["en", "fr", "es"]);
  for (const locale of ["en", "fr", "es"] as const) {
    expect(Object.keys(shopCopy[locale]).sort()).toEqual(
      Object.keys(shopCopy.en).sort(),
    );
    for (const value of Object.values(shopCopy[locale]))
      expect(value.trim().length).toBeGreaterThan(0);
    for (const category of catalogCategories) {
      const translated = categoryLabel(category, locale);
      expect(translated).toBeTruthy();
      if (locale !== "en") expect(translated).not.toBe(category);
    }
  }
  expect(shopCopy.fr.defaultBio).toBe(
    "Créateur de produits numériques, passionné d'albums de souvenirs et de voyages",
  );
  expect(shopCopy.es.defaultBio).toBe(
    "Creador de productos digitales, apasionado por los álbumes de recuerdos y los viajes",
  );
  expect(parseStoreLocale("ar", "FR")).toBe("en");
  expect(parseStoreLocale(undefined, "AR")).toBe("en");
  expect(parseStoreLocale(undefined, "ES")).toBe("es");
});

test("saved localized descriptions win, known defaults translate, custom originals remain intact", () => {
  const original = "My personal description";
  expect(localizedBio("fr", undefined, undefined, original)).toBe(original);
  expect(
    localizedBio(
      "fr",
      { FR: "Ma boutique" },
      { FR: "Notre boutique" },
      original,
    ),
  ).toBe("Ma boutique");
  expect(localizedBio("es", { EN: original })).toBe(original);
  expect(
    localizedBio(
      "fr",
      undefined,
      undefined,
      "Digital Product Creator, Scrapbook Lover And Travel & Design",
    ),
  ).toBe(shopCopy.fr.defaultBio);
  expect(localizedSubtitle("fr", "Digital Download", "digital")).toBe(
    shopCopy.fr.digital,
  );
  expect(localizedSubtitle("es", "Original custom subtitle", "digital")).toBe(
    "Original custom subtitle",
  );
  expect(
    localizedSubtitle("es", "Original", "digital", "Subtítulo guardado"),
  ).toBe("Subtítulo guardado");
});

test("localized profile editing preserves credentials, codes, wallets and original records; legacy Arabic remains saveable", () => {
  const before = structuredClone(initialPlatformState);
  const id = before.guides.find((g) => g.status === "approved")!.id;
  const guide = before.guides.find((g) => g.id === id)!;
  const next = saveGuideShopProfile(before, id, {
    shopName: guide.shopName ?? "",
    profileImage: guide.profileImage ?? "",
    bios: { EN: "My shop", FR: "Ma boutique", ES: "Mi tienda" },
  });
  expect(next.products).toEqual(before.products);
  expect(next.transfers).toEqual(before.transfers);
  expect(next.guides.find((g) => g.id === id)?.code).toBe(guide.code);
  expect(next.guides.find((g) => g.id === id)?.pending).toEqual(guide.pending);
  expect(next.guides.find((g) => g.id === id)?.bios?.FR).toBe("Ma boutique");
  expect(validPlatformState(next)).toBe(true);
  const legacy = JSON.parse(JSON.stringify(next));
  legacy.guides[0].language = "AR";
  expect(validPlatformState(legacy)).toBe(true);
  expect(legacy.guides.length).toBe(before.guides.length);
  expect(() =>
    saveGuideShopProfile(before, id, {
      shopName: "",
      profileImage: "",
      bios: { AR: "unsupported" },
    }),
  ).toThrow();
  expect(() =>
    saveGuideShopProfile(before, id, {
      shopName: "",
      profileImage: "",
      bios: { FR: "x".repeat(501) },
    }),
  ).toThrow();
});

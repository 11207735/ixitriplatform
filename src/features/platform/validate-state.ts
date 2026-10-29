import type { PlatformState } from "./store";
import { isCatalogImageSource } from "@/features/products/images";
import { isProductVideoSource } from "@/features/products/preview-video";
import { catalogCategories } from "@/features/products/catalog";
import { normalizeSharedGuideCode } from "@/features/storefront/shared-contract";
import { isMessageLink } from "./message-links";
import { validOrderReview } from "./order-reviews";

const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.length <= max;
const strings = (value: unknown, max = 5000): value is string[] =>
  Array.isArray(value) &&
  value.length <= max &&
  value.every((item) => text(item, 200));
const descriptions = (value: unknown) =>
  value === undefined ||
  (object(value) &&
    Object.entries(value).every(
      ([key, entry]) => ["EN", "FR", "ES"].includes(key) && text(entry, 500),
    ));
const money = (value: unknown) =>
  object(value) &&
  Number.isSafeInteger(value.amountMinor) &&
  Number(value.amountMinor) >= 0 &&
  ["USD", "MAD", "EUR"].includes(String(value.currency));
const image = (value: unknown) =>
  object(value) &&
  text(value.src, 3_000_000) &&
  isCatalogImageSource(value.src) &&
  text(value.alt, 500) &&
  (!value.crop ||
    (object(value.crop) &&
      ["x", "y", "width", "height", "sourceWidth", "sourceHeight"].every(
        (key) =>
          typeof (value.crop as Record<string, unknown>)[key] === "number" &&
          Number.isFinite((value.crop as Record<string, number>)[key]) &&
          (value.crop as Record<string, number>)[key] >= 0,
      )));

export function validPlatformState(value: unknown): value is PlatformState {
  if (
    object(value) &&
    value.orderReviews !== undefined &&
    (!Array.isArray(value.orderReviews) ||
      value.orderReviews.length > 100000 ||
      !value.orderReviews.every(validOrderReview) ||
      new Set(value.orderReviews.map((row) => `${row.shopId}/${row.id}`))
        .size !== value.orderReviews.length)
  )
    return false;
  if (
    object(value) &&
    value.sharedGuideShopInitialized !== undefined &&
    typeof value.sharedGuideShopInitialized !== "boolean"
  )
    return false;
  if (
    object(value) &&
    value.messageDismissals !== undefined &&
    (!object(value.messageDismissals) ||
      Object.values(value.messageDismissals).some(
        (entries) =>
          !object(entries) ||
          Object.entries(entries).some(
            ([id, date]) =>
              !text(id, 200) ||
              !text(date, 100) ||
              !Number.isFinite(Date.parse(date)),
          ),
      ))
  )
    return false;
  if (
    object(value) &&
    value.saleConfirmations !== undefined &&
    (!Array.isArray(value.saleConfirmations) ||
      value.saleConfirmations.length > 100000 ||
      !value.saleConfirmations.every(
        (sale) =>
          object(sale) &&
          text(sale.id, 80) &&
          text(sale.guideId, 80) &&
          text(sale.promoCode, 64) &&
          Number.isSafeInteger(sale.quantity) &&
          Number(sale.quantity) >= 1 &&
          Number(sale.quantity) <= 1000 &&
          Number.isSafeInteger(sale.unitAmountMinor) &&
          Number(sale.unitAmountMinor) > 0 &&
          Number(sale.unitAmountMinor) <= 1_000_000 &&
          sale.totalAmountMinor ===
            Number(sale.quantity) * Number(sale.unitAmountMinor) &&
          ["USD", "EUR", "MAD"].includes(String(sale.currency)) &&
          (sale.productId === undefined || text(sale.productId, 80)) &&
          (sale.productTitle === undefined || text(sale.productTitle, 120)) &&
          text(sale.reference, 120) &&
          text(sale.note, 1000) &&
          typeof sale.confirmedAt === "string" &&
          Number.isFinite(Date.parse(sale.confirmedAt)) &&
          (sale.updatedAt === undefined ||
            (text(sale.updatedAt, 100) &&
              Number.isFinite(Date.parse(sale.updatedAt)))) &&
          (sale.purchaseEvidence === undefined ||
            (object(sale.purchaseEvidence) &&
              text(sale.purchaseEvidence.reference, 1000) &&
              sale.purchaseEvidence.reference.trim().length >= 10 &&
              sale.purchaseEvidence.reviewedBy === "admin" &&
              text(sale.purchaseEvidence.reviewedAt, 100) &&
              Number.isFinite(Date.parse(sale.purchaseEvidence.reviewedAt)))),
      ))
  )
    return false;
  if (
    object(value) &&
    Array.isArray(value.messages) &&
    !value.messages.every(
      (message) =>
        object(message) &&
        text(message.id, 100) &&
        text(message.title, 120) &&
        text(message.body, 5000) &&
        (message.recipients === "all" || strings(message.recipients)) &&
        text(message.date, 100) &&
        (message.pinned === undefined || typeof message.pinned === "boolean") &&
        (!message.link ||
          (text(message.link, 2000) && isMessageLink(message.link))) &&
        (!message.linkLabel || text(message.linkLabel, 80)) &&
        (!message.kind ||
          ["message", "transfer", "sale"].includes(String(message.kind))),
    )
  )
    return false;
  if (
    object(value) &&
    value.preferences !== undefined &&
    (!object(value.preferences) ||
      Object.values(value.preferences).some(
        (entry) =>
          !object(entry) ||
          Object.values(entry).some((item) => !text(item, 3000)),
      ))
  )
    return false;
  if (
    !object(value) ||
    !Array.isArray(value.products) ||
    !Array.isArray(value.guides) ||
    !object(value.shops) ||
    !object(value.settings) ||
    !Array.isArray(value.collections)
  )
    return false;
  if (
    value.products.length > 5000 ||
    value.guides.length > 5000 ||
    value.collections.length > 5000
  )
    return false;
  if (
    !value.products.every(
      (p) =>
        object(p) &&
        text(p.id, 80) &&
        (p.sourceProductId === undefined || text(p.sourceProductId, 80)) &&
        text(p.title, 120) &&
        text(p.description, 2000) &&
        catalogCategories.includes(p.category as never) &&
        ["digital", "physical"].includes(String(p.productType)) &&
        ["active", "inactive"].includes(String(p.status)) &&
        image(p.image) &&
        (!p.gallery ||
          (Array.isArray(p.gallery) &&
            p.gallery.length <= 6 &&
            p.gallery.every(image))) &&
        money(p.price) &&
        money(p.commission) &&
        (!p.promotionalPrice || money(p.promotionalPrice)) &&
        strings(p.languages, 4) &&
        p.languages.every((lang) => ["EN", "FR", "ES"].includes(lang)) &&
        (!p.previewVideo ||
          (text(p.previewVideo, 3000) &&
            isProductVideoSource(p.previewVideo))) &&
        (!p.translations ||
          (object(p.translations) &&
            Object.entries(p.translations).every(
              ([lang, entry]) =>
                ["EN", "FR", "ES"].includes(lang) &&
                object(entry) &&
                text(entry.title, 120) &&
                text(entry.description, 2000) &&
                (entry.subtitle === undefined || text(entry.subtitle, 500)),
            ))),
    )
  )
    return false;
  if (
    !value.guides.every(
      (g) =>
        object(g) &&
        text(g.id, 80) &&
        text(g.name, 100) &&
        (g.shopName === undefined || text(g.shopName, 100)) &&
        descriptions(g.bios) &&
        (g.profileImage === undefined ||
          (text(g.profileImage, 3_000_000) &&
            isCatalogImageSource(g.profileImage))) &&
        (g.profileEditStatus === undefined ||
          ["locked", "requested", "approved"].includes(
            String(g.profileEditStatus),
          )) &&
        (g.profileEditGrant === undefined || text(g.profileEditGrant, 80)) &&
        (g.profileEditStatus !== "approved" ||
          (text(g.profileEditGrant, 80) && g.profileEditGrant.length > 0)) &&
        ["profileEditRequestedAt", "profileUpdatedAt", "shopUpdatedAt"].every(
          (key) =>
            g[key] === undefined ||
            (text(g[key], 100) &&
              Number.isFinite(Date.parse(g[key] as string))),
        ) &&
        text(g.city, 100) &&
        (g.bankAccountName === undefined || text(g.bankAccountName, 100)) &&
        (g.rib === undefined || (text(g.rib, 24) && /^\d{24}$/.test(g.rib))) &&
        (g.verificationCode === undefined ||
          (text(g.verificationCode, 6) &&
            /^\d{6}$/.test(g.verificationCode))) &&
        (g.verificationAttempts === undefined ||
          (Number.isSafeInteger(g.verificationAttempts) &&
            Number(g.verificationAttempts) >= 0)) &&
        text(g.code, 64) &&
        normalizeSharedGuideCode(g.code) === g.code &&
        // Preserve legacy accounts; new preferences are validated separately.
        ["EN", "FR", "ES", "AR"].includes(String(g.language)) &&
        ["pending", "approved", "suspended", "rejected"].includes(
          String(g.status),
        ) &&
        Number.isSafeInteger(g.visits) &&
        Number(g.visits) >= 0 &&
        Number.isSafeInteger(g.sales) &&
        Number(g.sales) >= 0 &&
        money(g.lifetime) &&
        money(g.pending) &&
        money(g.available),
    )
  )
    return false;
  for (const key of ["id", "code"])
    if (new Set(value.guides.map((g) => g[key])).size !== value.guides.length)
      return false;
  if (new Set(value.products.map((p) => p.id)).size !== value.products.length)
    return false;
  if (
    !Object.values(value.shops).every(
      (shop) =>
        object(shop) &&
        strings(shop.assignedProductIds) &&
        strings(shop.excludedProductIds) &&
        (!shop.design ||
          (object(shop.design) &&
            descriptions(shop.design.profileSubtitles) &&
            (!shop.design.productIds || strings(shop.design.productIds)) &&
            ["backgroundImage", "profileImage"].every(
              (key) =>
                !shop.design ||
                !(shop.design as Record<string, unknown>)[key] ||
                (typeof (shop.design as Record<string, unknown>)[key] ===
                  "string" &&
                  isCatalogImageSource(
                    (shop.design as Record<string, string>)[key],
                  )),
            ) &&
            ["profileName", "profileSubtitle", "brandName"].every(
              (key) =>
                !shop.design ||
                (shop.design as Record<string, unknown>)[key] === undefined ||
                text((shop.design as Record<string, unknown>)[key], 500),
            ))),
    )
  )
    return false;
  if (
    !value.collections.every(
      (c) =>
        object(c) &&
        text(c.id, 80) &&
        text(c.owner, 80) &&
        text(c.title, 120) &&
        text(c.description, 2000) &&
        (c.translations === undefined ||
          (object(c.translations) &&
            Object.entries(c.translations).every(
              ([language, entry]) =>
                ["EN", "FR", "ES"].includes(language) &&
                object(entry) &&
                text(entry.title, 120) &&
                text(entry.description, 2000),
            ))) &&
        typeof c.active === "boolean" &&
        strings(c.productIds) &&
        (!c.image ||
          (text(c.image, 3_000_000) && isCatalogImageSource(c.image))),
    )
  )
    return false;
  return (
    text(value.settings.name, 80) &&
    text(value.settings.headline, 150) &&
    text(value.settings.description, 1000) &&
    text(value.settings.supportEmail, 254) &&
    ["audit", "gifts", "messages", "transfers"].every((key) =>
      Array.isArray(value[key]),
    ) &&
    object(value.cards) &&
    object(value.presence) &&
    text(value.selectedGuide, 80)
  );
}

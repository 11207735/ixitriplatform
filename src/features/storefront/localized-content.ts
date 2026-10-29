import type { CatalogLanguage } from "@/features/products/catalog";
import type { StoreLocale } from "./types";
import { shopCopy } from "./shop-copy";

export type LocalizedDescriptions = Partial<Record<CatalogLanguage, string>>;
const defaultDescriptions = new Set([
  "Digital Product Creator, Scrapbook Lover And Travel & Design",
  "Digital Product Creator, Scrapbook Lover & Travel Designer",
]);
/** Only known default copy is translated automatically. Custom copy stays intact. */
export function localizedBio(
  locale: StoreLocale,
  guide?: LocalizedDescriptions,
  design?: LocalizedDescriptions,
  original?: string,
) {
  const key = locale.toUpperCase() as CatalogLanguage;
  const saved =
    guide?.[key]?.trim() || guide?.EN?.trim() || design?.[key]?.trim();
  if (saved) return saved;
  if (original?.trim() && !defaultDescriptions.has(original.trim()))
    return original;
  const fallback = guide?.EN?.trim() || design?.EN?.trim();
  return fallback || shopCopy[locale].defaultBio;
}
export function localizedSubtitle(
  locale: StoreLocale,
  original: string | undefined,
  type: "digital" | "physical",
  saved?: string,
) {
  if (saved?.trim()) return saved;
  if (
    original?.trim() &&
    !/^(digital download|physical item)$/i.test(original.trim())
  )
    return original;
  return shopCopy[locale][type];
}

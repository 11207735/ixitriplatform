import {
  catalogProducts,
  type CatalogLanguage,
  type CatalogProduct,
} from "./catalog";
/** Read-only demo repository. Admin edits are session previews, not persistence. */
export function getPublicProducts(
  source: readonly CatalogProduct[] = catalogProducts,
) {
  return source
    .filter(
      (p) =>
        p.status === "active" &&
        (!p.shopOwner || p.shopOwner === "platform") &&
        p.publicCollection,
    )
    .map((product) => ({
      id: product.id,
      slug: product.slug,
      title: product.title,
      description: product.description,
      productType: product.productType,
      image: product.image,
      gallery: product.gallery,
      translations: product.translations,
      category: product.category,
      discoveryCategory: product.discoveryCategory,
      createdAt: product.createdAt,
      price: product.price,
      promotionalPrice: product.promotionalPrice,
      localOnly: product.localOnly,
      languages: product.languages,
      featured: product.featured,
      destinations: product.destinations,
      imageRatio: product.imageRatio,
    }));
}
export type PublicProduct = ReturnType<typeof getPublicProducts>[number];
export function getProductBySlug(slug: string) {
  return catalogProducts.find(
    (p) =>
      p.status === "active" &&
      p.publicCollection &&
      p.productType === "digital" &&
      p.slug === slug,
  );
}
export function localizeProduct<
  T extends {
    title: string;
    description: string;
    translations?: Partial<
      Record<CatalogLanguage, { title: string; description: string }>
    >;
  },
>(product: T, language: string): T {
  return {
    ...product,
    ...product.translations?.[language.toUpperCase() as CatalogLanguage],
  };
}
export const discoveryCategories = [
  "All Products",
  "Scrapbook Styles",
  "Instagram Stories",
  "Instagram Posts",
  "T-shirt Designs",
  "Hoodie Designs",
];
export function productPath(
  product: { slug?: string; id?: string; localOnly?: boolean },
  ref?: string,
  language?: string,
) {
  const query = new URLSearchParams();
  if (ref) query.set("ref", ref);
  if (language && language !== "all") query.set("lang", language.toLowerCase());
  const path = product.localOnly
    ? `/preview/products/${product.id}`
    : `/products/${product.slug}`;
  return `${path}${query.size ? `?${query}` : ""}`;
}

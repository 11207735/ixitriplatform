import type { ShopDesign } from "@/features/platform/shop-catalog";

export function selectMainProduct<
  T extends { id: string; title: string; category: string; featured?: boolean },
>(products: T[], design?: ShopDesign) {
  if (design?.mainProductId !== undefined)
    return (
      products.find((product) => product.id === design.mainProductId) ?? null
    );
  return (
    products.find((product) => product.featured) ??
    products.find((product) =>
      /scrapbook/i.test(`${product.category} ${product.title}`),
    ) ??
    products[0] ??
    null
  );
}

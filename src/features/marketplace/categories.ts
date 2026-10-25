import type { PublicProduct } from "@/features/products/repository";

/** Browse labels map to canonical categories/IDs; they never create inventory. */
export const shopCategories = [
  {
    slug: "scrapbooks",
    name: "Scrapbooks",
    subtitle: "For stories worth keeping",
    image: "/marketplace/vintage-paper.png",
    description:
      "Printable papers and scrapbook layouts for the memories you make.",
    categories: ["Scrapbook Styles"],
  },
  {
    slug: "gifts",
    name: "Gifts",
    subtitle: "Thoughtful & personal",
    image: "/storefront/artisan-collection.png",
    description:
      "Thoughtful keepsakes for personal occasions and moments worth remembering.",
    categories: ["Artisan Home & Gifts"],
  },
  {
    slug: "clothing",
    name: "Clothing",
    subtitle: "Wear your imagination",
    image: "/marketplace/tshirt-design.png",
    description:
      "Discover clothing artwork and physical pieces when available. Each product identifies whether it includes digital files or a physical item.",
    categories: ["T-shirt Designs", "Hoodie Designs", "Clothing"],
  },
  {
    slug: "journal-templates",
    name: "Journal Templates",
    subtitle: "Make room for memories",
    image: "/marketplace/journal-kit.png",
    description:
      "Printable journal elements, gathered from the shared scrapbook collection.",
    categories: ["Journal Templates"],
    ids: ["IX-P302"],
  },
  {
    slug: "instagram-stories",
    name: "Instagram Stories",
    subtitle: "Tell your story beautifully",
    image: "/marketplace/social-templates.png",
    description: "Portrait social templates for the stories you share.",
    categories: ["Instagram Stories"],
  },
  {
    slug: "instagram-posts",
    name: "Instagram Posts",
    subtitle: "A little everyday inspiration",
    image: "/marketplace/social-templates.png",
    description: "Coordinated post layouts for a thoughtful, creative feed.",
    categories: ["Instagram Posts"],
  },
  {
    slug: "canva-templates",
    name: "Canva Templates",
    subtitle: "Create something your own",
    image: "/marketplace/social-templates.png",
    description:
      "Designs categorized for Canva. Confirm included files, editing compatibility, and usage rights on a verified listing before purchasing.",
    categories: ["Canva Templates"],
  },
] as const;

export function getShopCategory(slug: string) {
  return shopCategories.find((category) => category.slug === slug);
}

export function productsForCategory(slug: string, products: PublicProduct[]) {
  const category = getShopCategory(slug);
  if (!category) return [];
  const names: readonly string[] = category.categories;
  const ids: readonly string[] = "ids" in category ? category.ids : [];
  return products.filter(
    (product) => names.includes(product.category) || ids.includes(product.id),
  );
}

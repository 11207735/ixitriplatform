import { notFound } from "next/navigation";
import { BrowsePage } from "@/features/marketplace/browse-page";
import {
  getShopCategory,
  shopCategories,
} from "@/features/marketplace/categories";
import type { MarketplaceQuery } from "@/features/marketplace/context";
export function generateStaticParams() {
  return shopCategories.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return {
    title: getShopCategory((await params).slug)?.name ?? "Collection not found",
  };
}
export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<MarketplaceQuery>;
}) {
  const { slug } = await params;
  const category = getShopCategory(slug);
  if (!category) notFound();
  return (
    <BrowsePage
      title={category.name}
      description={category.description}
      searchParams={searchParams}
      kind={slug}
    />
  );
}

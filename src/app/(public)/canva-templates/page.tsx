import { BrowsePage } from "@/features/marketplace/browse-page";
import { getShopCategory } from "@/features/marketplace/categories";
import type { MarketplaceQuery } from "@/features/marketplace/context";
export const metadata = { title: "Canva Templates" };
export default function CanvaTemplates({
  searchParams,
}: {
  searchParams: Promise<MarketplaceQuery>;
}) {
  return (
    <BrowsePage
      title="Canva Templates"
      description={getShopCategory("canva-templates")!.description}
      searchParams={searchParams}
      kind="canva-templates"
    />
  );
}

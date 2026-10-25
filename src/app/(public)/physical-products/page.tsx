import { BrowsePage } from "@/features/marketplace/browse-page";
import type { MarketplaceQuery } from "@/features/marketplace/context";
export const metadata = { title: "Physical Products" };
export default function PhysicalProducts({
  searchParams,
}: {
  searchParams: Promise<MarketplaceQuery>;
}) {
  return (
    <BrowsePage
      title="Physical Products"
      description="Tangible creations, thoughtfully selected. Each product identifies whether it is a physical item or a digital design file."
      searchParams={searchParams}
      kind="physical"
    />
  );
}

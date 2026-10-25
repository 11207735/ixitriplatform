import { BrowsePage } from "@/features/marketplace/browse-page";
import type { MarketplaceQuery } from "@/features/marketplace/context";
export const metadata = { title: "Digital Products" };
export default function DigitalProducts({
  searchParams,
}: {
  searchParams: Promise<MarketplaceQuery>;
}) {
  return (
    <BrowsePage
      title="Digital Products"
      description="Scrapbook papers, journal elements, social templates, and artwork. Made to download and make your own."
      searchParams={searchParams}
      kind="digital"
    />
  );
}

import { LocalCollection } from "@/features/marketplace/local-collection";
import {
  getMarketplaceReferral,
  single,
  type MarketplaceQuery,
} from "@/features/marketplace/context";
export const metadata = {
  title: "Collection preview",
  robots: { index: false, follow: false },
};
export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<MarketplaceQuery>;
}) {
  const query = await searchParams;
  return (
    <LocalCollection
      id={(await params).id}
      referral={await getMarketplaceReferral(query)}
      language={single(query, "lang")}
    />
  );
}

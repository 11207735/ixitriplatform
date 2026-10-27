import { PublicBrowse } from "@/features/marketplace/public-browse";
import {
  getMarketplaceReferral,
  single,
  type MarketplaceQuery,
} from "@/features/marketplace/context";
export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<MarketplaceQuery>;
}) {
  const query = await searchParams;
  return (
    <PublicBrowse
      key={JSON.stringify(query)}
      referral={await getMarketplaceReferral(query)}
      initial={{
        type: single(query, "type"),
        category: single(query, "category"),
        destination: single(query, "destination"),
        lang: single(query, "lang"),
      }}
    />
  );
}

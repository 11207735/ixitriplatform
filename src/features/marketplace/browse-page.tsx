import { PublicBrowse } from "./public-browse";
import { BotanicalDivider } from "./botanical";
import {
  getMarketplaceReferral,
  single,
  type MarketplaceQuery,
} from "./context";

export async function BrowsePage({
  title,
  description,
  searchParams,
  kind = "all",
}: {
  title: string;
  description: string;
  searchParams: Promise<MarketplaceQuery>;
  kind?: string;
}) {
  const query = await searchParams;
  return (
    <>
      <div className="pw-page-heading">
        <p className="pw-eyebrow">THE IXITRI COLLECTION</p>
        <h1>{title}</h1>
        <BotanicalDivider />
        <p>{description}</p>
      </div>
      <PublicBrowse
        kind={kind}
        referral={await getMarketplaceReferral(query)}
        initial={{
          type: single(query, "type"),
          category: single(query, "category"),
          lang: single(query, "lang"),
        }}
      />
    </>
  );
}

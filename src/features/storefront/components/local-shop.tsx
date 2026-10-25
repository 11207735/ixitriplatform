"use client";
import { usePlatform } from "@/features/platform/store";
import { GuideStorefront } from "./storefront";
export function LocalShop({ id }: { id: string }) {
  const state = usePlatform();
  const source = state.guides.find((guide) => guide.id === id);
  if (!source || source.status !== "approved")
    return (
      <main className="sf-container sf-empty">
        <h1>Shop preview unavailable.</h1>
        <p>Select an approved guide in the Admin to preview that shop.</p>
      </main>
    );
  return (
    <div className="sf-local-shop">
      <p className="sf-local-shop-notice">
        Local shop preview · saved in this browser · Etsy checkout prices are
        unchanged.
      </p>
      <GuideStorefront
        guide={{
          name: source.name.replace(" · Demo", ""),
          city: source.city,
          referralCode: source.code,
          promoCode: source.code,
          preferredLanguage: source.language,
          status: source.status,
          dataMode: "demo",
        }}
        products={[]}
        categories={[]}
      />
    </div>
  );
}

export function SharedShopPreview() {
  return (
    <GuideStorefront
      sharedShopPreview
      guide={{
        name: "Your local guide",
        city: "Morocco",
        referralCode: "GUIDE_PREVIEW",
        promoCode: "GUIDE_PREVIEW",
        preferredLanguage: "EN",
        status: "approved",
        dataMode: "demo",
      }}
      products={[]}
      categories={[]}
    />
  );
}

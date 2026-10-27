import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  getStorefrontGuide,
  getStorefrontProducts,
} from "@/features/storefront/server";
import { GuideStorefront } from "@/features/storefront/components/storefront";
import { catalogCategories } from "@/features/products/catalog";
import { sharedStorageEnabled } from "@/features/platform/server-database";
import { getSharedStorefront } from "@/features/storefront/shared-server";
import { SharedStorefront } from "@/features/storefront/components/shared-storefront";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "The Morocco Scrapbook",
  description:
    "A Moroccan scrapbook, shared by your local guide. Discover the story and learn about IXITRI on one page.",
  robots: { index: false, follow: false },
};
export default async function GuideStorefrontPage({
  params,
  searchParams,
}: {
  params: Promise<{ referralCode: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { referralCode } = await params;
  const query = await searchParams;
  if (sharedStorageEnabled()) {
    const snapshot = await getSharedStorefront(referralCode);
    if (!snapshot) notFound();
    return (
      <Suspense fallback={<div className="sf-loading">Loading store…</div>}>
        <SharedStorefront initial={snapshot} />
      </Suspense>
    );
  }
  const guide = await getStorefrontGuide(referralCode);
  if (!guide) notFound();
  const products = await getStorefrontProducts(guide);
  const selectedId =
    typeof query.product === "string" ? query.product : undefined;
  if (
    query.product &&
    (!selectedId || !products.some((product) => product.id === selectedId))
  )
    notFound();
  return (
    <Suspense
      fallback={<div className="sf-loading">IXITRI · Loading store…</div>}
    >
      <GuideStorefront
        guide={guide}
        products={products}
        categories={catalogCategories}
        selectedId={selectedId}
      />
    </Suspense>
  );
}

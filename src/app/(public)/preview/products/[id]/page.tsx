import { Suspense } from "react";
import { LocalProduct } from "@/features/marketplace/local-product";
export const metadata = {
  title: "Local product preview",
  robots: { index: false, follow: false },
};
export default async function PreviewProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<p className="mp-detail">Loading product preview…</p>}>
      <LocalProduct id={(await params).id} />
    </Suspense>
  );
}

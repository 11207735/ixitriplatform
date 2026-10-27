import { SharedShopPreview } from "@/features/storefront/components/local-shop";
import { PublicPlatformProvider } from "@/features/platform/public-context";
import { readPublicPlatform } from "@/features/platform/public-server";
import { Suspense } from "react";
export const metadata = {
  title: "IXITRI · Shop preview",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
export default async function IXITRIPreviewPage() {
  return (
    <Suspense fallback={null}>
      <PublicPlatformProvider state={await readPublicPlatform()}>
        <SharedShopPreview />
      </PublicPlatformProvider>
    </Suspense>
  );
}

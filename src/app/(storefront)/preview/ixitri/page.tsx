import IXITRIMobileShop from "@/features/storefront/components/ixitri-mobile-shop";
import { Suspense } from "react";
export const metadata = {
  title: "IXITRI · Nourdine’s digital studio",
  robots: { index: false, follow: false },
};
export default function IXITRIPreviewPage() {
  return (
    <Suspense fallback={null}>
      <IXITRIMobileShop />
    </Suspense>
  );
}

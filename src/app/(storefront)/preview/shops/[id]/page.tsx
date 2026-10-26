import "@/features/admin/admin.css";
import { Suspense } from "react";
import {
  LocalShop,
  SharedShopPreview,
} from "@/features/storefront/components/local-shop";
import { AdminDemoProvider } from "@/features/admin/demo-context";
import {
  adminAuthConfigured,
  isAdminAuthenticated,
} from "@/features/platform/admin-auth";
import { AdminSignIn } from "@/features/admin/components/admin-sign-in";
import {
  readSharedPlatform,
  sharedStorageEnabled,
} from "@/features/platform/server-database";
import { getSharedStorefront } from "@/features/storefront/shared-server";
import { SharedStorefront } from "@/features/storefront/components/shared-storefront";
import { notFound } from "next/navigation";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Local guide shop preview",
  robots: { index: false, follow: false },
};
export default async function LocalShopPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (id === "all") {
    const shared = sharedStorageEnabled();
    if (shared && !(await isAdminAuthenticated()))
      return <AdminSignIn configured={adminAuthConfigured()} />;
    return (
      <Suspense fallback={<p>Loading shared shop…</p>}>
        <AdminDemoProvider shared={shared}>
          <SharedShopPreview />
        </AdminDemoProvider>
      </Suspense>
    );
  }
  if (sharedStorageEnabled()) {
    const guide = (await readSharedPlatform()).state.guides.find(
      (item) => item.id === id,
    );
    const snapshot = guide && (await getSharedStorefront(guide.code));
    if (!snapshot) notFound();
    return (
      <Suspense fallback={<p>Loading shop…</p>}>
        <SharedStorefront initial={snapshot} />
      </Suspense>
    );
  }
  return (
    <Suspense
      fallback={<main className="sf-container">Loading shop preview…</main>}
    >
      <LocalShop id={id} />
    </Suspense>
  );
}

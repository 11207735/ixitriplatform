import { Suspense } from "react";
import { AdminDemoProvider } from "@/features/admin/demo-context";
import { StoreDesignEditor } from "@/features/admin/views/store-design-editor";
import "@/features/admin/admin.css";
import "@/features/admin/store-design-editor.css";
import { sharedStorageEnabled } from "@/features/platform/server-database";
import {
  adminAuthConfigured,
  isAdminAuthenticated,
} from "@/features/platform/admin-auth";
import { AdminSignIn } from "@/features/admin/components/admin-sign-in";

export const metadata = {
  title: "Edit all guide shops",
  robots: { index: false, follow: false },
};
export default async function EditGuideStorePage() {
  const shared = sharedStorageEnabled();
  if (shared && !(await isAdminAuthenticated()))
    return <AdminSignIn configured={adminAuthConfigured()} />;
  return (
    <Suspense fallback={<p>Loading store editor…</p>}>
      <AdminDemoProvider shared={shared}>
        <StoreDesignEditor />
      </AdminDemoProvider>
    </Suspense>
  );
}

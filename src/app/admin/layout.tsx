import type { Metadata } from "next";
import { AdminShell } from "@/features/admin/components/admin-shell";
import "@/features/admin/admin.css";
import { sharedStorageEnabled } from "@/features/platform/server-database";
import {
  adminAuthConfigured,
  isAdminAuthenticated,
} from "@/features/platform/admin-auth";
import { AdminSignIn } from "@/features/admin/components/admin-sign-in";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Admin workspace",
  robots: { index: false, follow: false },
};
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const shared = sharedStorageEnabled();
  if (shared && !(await isAdminAuthenticated()))
    return <AdminSignIn configured={adminAuthConfigured()} />;
  return <AdminShell shared={shared}>{children}</AdminShell>;
}

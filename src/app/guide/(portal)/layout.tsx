import { GuidePortal } from "@/features/guides/components/guide-portal";
import { sharedStorageEnabled } from "@/features/platform/server-database";
import { currentGuideId } from "@/features/guides/server-access";
import { isAdminAuthenticated } from "@/features/platform/admin-auth";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";
export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (sharedStorageEnabled()) {
    // Validate the credential on every request. Approval and private data remain
    // enforced by /api/guide/workspace; never serialize the catalog into RSC.
    if (!(await currentGuideId()) && !(await isAdminAuthenticated()))
      redirect("/guide/login?reason=session");
    return <GuidePortal>{children}</GuidePortal>;
  }
  redirect("/guide/login?reason=session");
}

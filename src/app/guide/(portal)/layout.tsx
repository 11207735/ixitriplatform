import { GuideShell } from "@/features/guides/components/guide-shell";
import { sharedStorageEnabled } from "@/features/platform/server-database";
import { getPrivateGuideSnapshot } from "@/features/guides/shared-server";
import { SharedGuideProvider } from "@/features/platform/guide-context";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";
export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (sharedStorageEnabled()) {
    const snapshot = await getPrivateGuideSnapshot();
    if (!snapshot) redirect("/guide/login?reason=session");
    return (
      <SharedGuideProvider initial={snapshot}>
        <GuideShell>{children}</GuideShell>
      </SharedGuideProvider>
    );
  }
  return <GuideShell>{children}</GuideShell>;
}

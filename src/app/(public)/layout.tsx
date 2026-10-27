import { SiteShell } from "@/components/layout/site-shell";
import { PublicPlatformProvider } from "@/features/platform/public-context";
import { readPublicPlatform } from "@/features/platform/public-server";
export const dynamic = "force-dynamic";
export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PublicPlatformProvider state={await readPublicPlatform()}>
      <SiteShell>{children}</SiteShell>
    </PublicPlatformProvider>
  );
}

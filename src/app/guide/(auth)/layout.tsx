import { GuideAuthShell } from "@/features/guides/components/auth-shell";
import { sharedStorageEnabled } from "@/features/platform/server-database";
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <GuideAuthShell shared={sharedStorageEnabled()}>{children}</GuideAuthShell>
  );
}

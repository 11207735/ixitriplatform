import { GuideAuthForm } from "@/features/guides/components/auth-form";
import { sharedStorageEnabled } from "@/features/platform/server-database";
export const dynamic = "force-dynamic";
export default function RegisterPage() {
  return <GuideAuthForm register shared={sharedStorageEnabled()} />;
}

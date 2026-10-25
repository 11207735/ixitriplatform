import { AuthForm } from "@/features/partners/components/auth-form";
import { sharedStorageEnabled } from "@/features/platform/server-database";
export const dynamic = "force-dynamic";
export default function LoginPage() {
  return <AuthForm shared={sharedStorageEnabled()} />;
}

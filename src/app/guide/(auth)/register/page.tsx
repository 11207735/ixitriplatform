import { AuthForm } from "@/features/partners/components/auth-form";
import { sharedStorageEnabled } from "@/features/platform/server-database";
export const dynamic = "force-dynamic";
export default function RegisterPage() {
  return <AuthForm register shared={sharedStorageEnabled()} />;
}

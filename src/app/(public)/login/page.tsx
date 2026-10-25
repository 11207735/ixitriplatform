import { CustomerAccount } from "@/features/marketplace/customer-account";
export const metadata = { title: "Sign in" };
export default function LoginPage() {
  return <CustomerAccount mode="signin" />;
}

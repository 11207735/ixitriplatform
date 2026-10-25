import { CustomerAccount } from "@/features/marketplace/customer-account";
export const metadata = { title: "Sign up" };
export default function RegisterPage() {
  return <CustomerAccount mode="signup" />;
}

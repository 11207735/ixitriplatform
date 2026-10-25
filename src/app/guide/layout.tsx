import type { Metadata } from "next";
import "@/features/partners/partner.css";
export const metadata: Metadata = {
  title: "Guide partner portal",
  robots: { index: false, follow: false },
};
export default function GuideLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="partner-app">{children}</div>;
}

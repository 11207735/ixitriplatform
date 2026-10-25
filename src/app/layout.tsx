import type { Metadata } from "next";
import "./globals.css";
import "@/features/platform/platform.css";
import "./mobile.css";
export const metadata: Metadata = {
  title: {
    default: "IXITRI — Morocco, through local eyes",
    template: "%s | IXITRI",
  },
  description:
    "Discover Morocco through local connections and thoughtfully curated digital travel guides. Purchases take place on Etsy.",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Public, admin and guide layouts own their headers and footers independently.
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

import { PlatformName } from "@/features/platform/home-intro";
import { ReferralLink as Link } from "@/features/marketplace/referral-link";
import { Search } from "lucide-react";
import type { ReactNode } from "react";
import { LanguageControl } from "@/features/marketplace/language-control";
import { MobileNavigation } from "@/features/marketplace/mobile-navigation";
import { Botanical } from "@/features/marketplace/botanical";
import "@/features/marketplace/marketplace.css";
import "@/features/marketplace/editorial.css";
import "@/features/marketplace/reference-home.css";

const navigation = [
  ["About", "/about"],
  ["Digital Products", "/digital-products"],
  ["Physical Products", "/physical-products"],
  ["Canva Templates", "/canva-templates"],
  ["Activities", "/activities"],
];
const footerColumns = [
  {
    title: "Shop",
    links: [
      ["Scrapbooks", "/categories/scrapbooks"],
      ["Gifts", "/categories/gifts"],
      ["Clothing", "/categories/clothing"],
      ["Journal Templates", "/categories/journal-templates"],
      ["Instagram Templates", "/products?category=Instagram+Templates"],
    ],
  },
  { title: "Explore", links: navigation },
  {
    title: "Partners",
    links: [
      ["Become a Partner", "/partners"],
      ["Partner Login", "/guide/login"],
      ["Guide Portal", "/guide"],
    ],
  },
  {
    title: "Support",
    links: [
      ["Contact", "/contact"],
      ["FAQ", "/faq"],
      ["Privacy Policy", "/privacy"],
      ["Terms of Service", "/terms"],
    ],
  },
];

export function SiteShell({
  children,
  showHeader = true,
  className = "",
}: {
  children: ReactNode;
  showHeader?: boolean;
  className?: string;
}) {
  return (
    <div className={`mp-app pw-storefront ${className}`}>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      {showHeader && (
        <header className="mp-header">
          <Link href="/" className="mp-brand" aria-label="IXITRI home">
            <span>
              <PlatformName />
              <small>THE IMMORTAL STAR</small>
            </span>
          </Link>
          <nav className="mp-main-nav" aria-label="Main navigation">
            {navigation.map(([label, href]) => (
              <Link href={href} key={label}>
                {label}
              </Link>
            ))}
          </nav>
          <div className="mp-header-actions">
            <Link
              href="/products#market-search"
              aria-label="Search the collection"
            >
              <Search size={21} strokeWidth={1.3} />
            </Link>
            <LanguageControl />
            <Link href="/login" className="cr-sign-in">
              Sign In
            </Link>
            <Link href="/register" className="cr-sign-up">
              Sign Up
            </Link>
          </div>
          <MobileNavigation navigation={navigation} />
        </header>
      )}
      <main id="main">{children}</main>
      <footer className="pw-footer">
        <div className="pw-footer-top">
          <div className="pw-footer-brand">
            <Link href="/" className="mp-brand">
              <span>
                <PlatformName />
              </span>
            </Link>
            <p>
              Thoughtful designs for stories,
              <br />
              memories, and creative souls.
            </p>
            <small>
              Shared sample collection.
              <br />
              Illustrative imagery and display prices.
            </small>
          </div>
          {footerColumns.map((column) => (
            <div key={column.title}>
              <h3>{column.title}</h3>
              {column.links.map(([label, href]) => (
                <Link key={label} href={href}>
                  {label}
                </Link>
              ))}
            </div>
          ))}
          <Botanical className="pw-footer-botanical" />
        </div>
        <div className="pw-footer-bottom">
          <p>© 2026 IXITRI. All rights reserved.</p>
          <span>Purchases on Etsy</span>
          <Link href="/privacy">Privacy Policy</Link>
          <Link href="/terms">Terms of Service</Link>
        </div>
      </footer>
    </div>
  );
}

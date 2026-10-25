"use client";
import { Menu } from "lucide-react";
import { ReferralLink as Link } from "./referral-link";
import { LanguageControl } from "./language-control";
export function MobileNavigation({ navigation }: { navigation: string[][] }) {
  return (
    <details
      className="mp-mobile-menu"
      onKeyDown={(event) => {
        if (event.key === "Escape") event.currentTarget.open = false;
      }}
    >
      <summary aria-label="Open navigation">
        <Menu size={23} strokeWidth={1.4} />
      </summary>
      <nav
        aria-label="Mobile navigation"
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a"))
            event.currentTarget.closest("details")?.removeAttribute("open");
        }}
      >
        {navigation.map(([label, href]) => (
          <Link href={href} key={label}>
            {label}
          </Link>
        ))}
        <div className="mp-mobile-menu-tools">
          <Link
            href="/products#market-search"
            aria-label="Search the collection"
          >
            Search the collection
          </Link>
          <label>
            Collection language
            <LanguageControl />
          </label>
        </div>
        <Link href="/login">Sign In</Link>
        <Link href="/register">Sign Up</Link>
      </nav>
    </details>
  );
}

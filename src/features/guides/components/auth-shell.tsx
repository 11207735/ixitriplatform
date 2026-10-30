import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PartnerBrand } from "@/features/partners/components/partner-brand";
import "../guide-dashboard.css";

export function GuideAuthShell({
  children,
  shared = false,
}: {
  children: ReactNode;
  shared?: boolean;
}) {
  return (
    <div className="gd-shell gd-auth-shell">
      <a href="#guide-auth-main" className="pk-skip">
        Skip to account form
      </a>
      <div className="gd-container gd-auth-container">
        <header className="gd-header gd-auth-header">
          <PartnerBrand />
          <Link
            prefetch={false}
            href="/partners"
            className="gd-auth-program-link"
          >
            Partner program <ArrowUpRight size={16} />
          </Link>
        </header>
        <main id="guide-auth-main">{children}</main>
        <footer className="gd-preview gd-auth-footer">
          <span>IXITRI Partners{!shared && " · local preview"}</span>
          <Link prefetch={false} href="/guide">
            {shared ? "Open guide dashboard" : "Explore the guide preview"}{" "}
            <ArrowUpRight size={14} />
          </Link>
        </footer>
      </div>
    </div>
  );
}

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PartnerBrand } from "./partner-brand";
export function PartnerPublicShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="pk-public">
      <a className="pk-skip" href="#partner-public-main">
        Skip to content
      </a>
      <header className="pk-public-header pk-container">
        <PartnerBrand />
        <nav aria-label="Partner navigation">
          <Link href="/partners#how-it-works">How it works</Link>
          <Link href="/guide/login">Partner Login</Link>
          <Link className="pk-button pk-primary" href="/guide/register">
            Join IXITRI <ArrowUpRight size={16} />
          </Link>
        </nav>
      </header>
      <main id="partner-public-main">{children}</main>
      <footer className="pk-public-footer pk-container">
        <PartnerBrand />
        <p>Local knowledge. Lasting memories.</p>
        <div>
          <Link href="/">IXITRI public site</Link>
          <Link href="/guide">Explore demo portal</Link>
        </div>
      </footer>
    </div>
  );
}

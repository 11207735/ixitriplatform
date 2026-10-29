"use client";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Mail, ChevronLeft, Menu } from "lucide-react";
import { usePlatform } from "@/features/platform/store";
import { GuidePresence } from "@/features/platform/guide-updates";
import { GuideNavigationDrawer } from "./navigation-drawer";
import { useSharedGuideMode } from "@/features/platform/guide-context";

export function DashboardShell({ children }: { children: ReactNode }) {
  const state = usePlatform();
  const shared = useSharedGuideMode();
  const guide =
    state.guides.find((g) => g.id === state.selectedGuide) ?? state.guides[0];
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  const router = useRouter();
  const requiresApproval = !!guide.phone && guide.status !== "approved";
  useEffect(() => {
    if (requiresApproval) router.replace("/guide/register");
  }, [requiresApproval, router]);
  if (requiresApproval)
    return (
      <div className="gd-shell">
        <p className="gd-container" role="status">
          Your account needs verification or admin approval.
        </p>
      </div>
    );
  return (
    <div className="gd-shell">
      <GuidePresence />
      <a href="#guide-main" className="pk-skip">
        Skip to partner workspace
      </a>
      <div className="gd-container">
        <header className="gd-header">
          <div className="gd-identity">
            {pathname !== "/guide" ? (
              <Link
                prefetch={false}
                href="/guide"
                className="gd-back"
                aria-label="Back to dashboard"
              >
                <ChevronLeft size={22} />
              </Link>
            ) : (
              <button
                type="button"
                className="gd-menu-button gd-navigation-trigger"
                onClick={() => setMenu(true)}
                aria-label="Open guide menu"
                aria-expanded={menu}
                aria-controls="guide-navigation-drawer"
              >
                <Menu size={25} strokeWidth={1.7} />
              </button>
            )}
          </div>
          <Link
            prefetch={false}
            href="/guide/messages"
            className="gd-menu-button gd-mail-button"
            aria-label="IXITRI Support messages and updates"
            aria-current={pathname === "/guide/messages" ? "page" : undefined}
          >
            <Mail size={25} strokeWidth={1.7} />
          </Link>
        </header>
        <main id="guide-main">{children}</main>
        <footer className="gd-preview">
          IXITRI Partners · {shared ? "Your guide dashboard" : "local preview"}{" "}
          · {guide.lifetime.currency}
        </footer>
      </div>
      <GuideNavigationDrawer open={menu} onClose={() => setMenu(false)} />
    </div>
  );
}

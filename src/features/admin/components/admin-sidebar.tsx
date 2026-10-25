"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { PanelLeftClose, PanelLeftOpen, Search, X } from "lucide-react";
import { navigation } from "../navigation";
export function AdminSidebar({
  collapsed = false,
  onCollapse,
  onNavigate,
  mobile = false,
}: {
  collapsed?: boolean;
  onCollapse?: () => void;
  onNavigate?: () => void;
  mobile?: boolean;
}) {
  const pathname = usePathname();
  const [search, setSearch] = useState("");
  return (
    <div
      className={`ad-sidebar ${collapsed ? "ad-sidebar-collapsed" : ""} ${mobile ? "ad-sidebar-mobile" : ""}`}
    >
      <div className="ad-sidebar-brand">
        <Link href="/admin" aria-label="IXITRI admin overview">
          <strong>
            IXITRI<span> / admin</span>
          </strong>
        </Link>
        <button
          className="ad-sidebar-toggle"
          aria-label={
            mobile
              ? "Close navigation"
              : collapsed
                ? "Expand sidebar"
                : "Collapse sidebar"
          }
          onClick={mobile ? onNavigate : onCollapse}
        >
          {mobile ? (
            <X size={18} />
          ) : collapsed ? (
            <PanelLeftOpen size={18} />
          ) : (
            <PanelLeftClose size={18} />
          )}
        </button>
      </div>
      {!collapsed && (
        <label className="ad-sidebar-search">
          <Search size={18} />
          <input
            aria-label="Search navigation"
            placeholder="Search navigation"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <kbd>/</kbd>
        </label>
      )}
      <nav className="ad-side-nav" aria-label="Admin navigation">
        {navigation.map((group) => {
          const items = group.items.filter((item) =>
            item.label.toLowerCase().includes(search.toLowerCase()),
          );
          return items.length ? (
            <section key={group.label}>
              <h2>{group.label}</h2>
              {items.map((item) => (
                <Link
                  href={item.href}
                  key={item.href}
                  onClick={onNavigate}
                  title={collapsed ? item.label : undefined}
                  aria-label={item.label}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className={pathname === item.href ? "active" : ""}
                >
                  <item.icon size={19} strokeWidth={1.6} />
                  <span>{item.label}</span>
                  {item.label === "Payout Requests" && !collapsed && (
                    <small>2</small>
                  )}
                </Link>
              ))}
            </section>
          ) : null;
        })}
        {search &&
          !navigation.some((g) =>
            g.items.some((i) =>
              i.label.toLowerCase().includes(search.toLowerCase()),
            ),
          ) && <p className="ad-sidebar-empty">No matching section.</p>}
      </nav>
      <div className="ad-sidebar-account">
        <div className="ad-owner-identity">
          <span className="ad-avatar">IO</span>
          <span>
            <strong>IXITRI Owner</strong>
            <small>Demo workspace</small>
          </span>
        </div>
      </div>
    </div>
  );
}

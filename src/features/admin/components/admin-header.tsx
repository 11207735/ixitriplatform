"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  Search,
  FolderDown,
  CalendarDays,
  Menu,
  CircleHelp,
} from "lucide-react";
import { adminItems } from "../navigation";
import { useAdminDemo } from "../demo-context";
import { Modal, EmptyState } from "./primitives";
import { exportDemoReport } from "./export";
export function RangeSelect() {
  const { days, setDays } = useAdminDemo();
  return (
    <label className="ad-range-select">
      <CalendarDays size={16} />
      <span className="sr-only">Date range</span>
      <select
        aria-label="Date range"
        value={days}
        onChange={(event) => setDays(Number(event.target.value))}
      >
        <option value={7}>Last 7 days</option>
        <option value={30}>Last 30 days</option>
        <option value={90}>Last 90 days</option>
      </select>
    </label>
  );
}
export function AdminHeader({ onMenu }: { onMenu: () => void }) {
  const pathname = usePathname();
  const title =
    adminItems.find((item) => item.href === pathname)?.label ??
    "Admin workspace";
  const { days, notify, guides } = useAdminDemo();
  const pending = guides.filter((g) => g.status === "pending");
  const profileRequests = guides.filter(
    (g) => g.profileEditStatus === "requested",
  );
  const notificationCount = pending.length + profileRequests.length;
  const [dialog, setDialog] = useState<
    "search" | "notifications" | "help" | null
  >(null);
  const [query, setQuery] = useState("");
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      const target = event.target;
      if (
        event.key !== "/" ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        document.querySelector("dialog[open]") ||
        (target instanceof HTMLElement &&
          target.closest('input, textarea, select, [contenteditable="true"]'))
      )
        return;
      event.preventDefault();
      setDialog("search");
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  const matches = adminItems.filter((item) =>
    `${item.label} ${item.description}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  return (
    <>
      <header className="ad-header">
        <div className="ad-header-title">
          <button
            className="ad-icon-button ad-mobile-menu"
            onClick={onMenu}
            aria-label="Open navigation"
          >
            <Menu size={22} />
          </button>
          <div>
            <h1>{title === "Overview" ? "Dashboard" : title}</h1>
            <p>
              Welcome back, IXITRI Owner{" "}
              <span className="ad-greeting-dot">·</span>{" "}
              <span className="ad-header-demo">Demo</span>
            </p>
          </div>
        </div>
        <div className="ad-header-actions">
          <button
            className="ad-icon-button"
            aria-label="Search workspace"
            onClick={() => setDialog("search")}
          >
            <Search size={19} />
          </button>
          <button
            className="ad-icon-button ad-header-help"
            aria-label="Workspace information"
            onClick={() => setDialog("help")}
          >
            <CircleHelp size={19} />
          </button>
          <button
            className="ad-icon-button ad-notification-button"
            aria-label="Open demo notifications"
            onClick={() => setDialog("notifications")}
          >
            <Bell size={19} />
            {notificationCount > 0 && (
              <span className="ix-notification-count">{notificationCount}</span>
            )}
          </button>
          <span className="ad-header-separator" />
          <RangeSelect />
          <button
            className="ad-button ad-primary ad-export"
            onClick={() => {
              exportDemoReport(days);
              notify(
                `Exported ${days}-day sample report. No private or live data included.`,
              );
            }}
          >
            Export <FolderDown size={16} />
          </button>
        </div>
      </header>
      {dialog && (
        <Modal
          title={
            dialog === "search"
              ? "Find your workspace"
              : dialog === "notifications"
                ? "Demo notifications"
                : "About this preview"
          }
          onClose={() => setDialog(null)}
        >
          {dialog === "search" ? (
            <>
              <label className="ad-search ad-search-full">
                <Search size={18} />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search admin sections"
                  aria-label="Search admin sections"
                />
              </label>
              <div className="ad-search-results">
                {matches.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDialog(null)}
                  >
                    <item.icon size={19} />
                    <span>
                      <strong>{item.label}</strong>
                      <small>{item.description}</small>
                    </span>
                  </Link>
                ))}
                {!matches.length && <EmptyState />}
              </div>
            </>
          ) : dialog === "notifications" ? (
            <div className="ad-action-list">
              <Link href="/admin/applications" onClick={() => setDialog(null)}>
                {pending.length} guide application
                {pending.length === 1 ? "" : "s"} await review{" "}
                <span>Preview only →</span>
              </Link>
              {pending.map((g) => (
                <Link
                  key={g.id}
                  href={`/admin/applications?review=${g.id}`}
                  onClick={() => setDialog(null)}
                >
                  {g.name}
                  <span>{g.email} · Review application →</span>
                </Link>
              ))}
              {profileRequests.map((guide) => (
                <Link
                  key={`profile-${guide.id}`}
                  href="/admin/guides"
                  onClick={() => setDialog(null)}
                >
                  {guide.name}
                  <span>Requests permission to edit their profile →</span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="ad-muted">
              This public workspace uses synthetic data. Products and guide
              updates are stored in this browser. Etsy verification, accounts,
              ledgers and payouts require an authorized server backend.
            </p>
          )}
        </Modal>
      )}
    </>
  );
}

"use client";
import { useState, type ReactNode } from "react";
import { FlaskConical, X, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { AdminDemoProvider, useAdminDemo } from "../demo-context";
import { AdminSidebar } from "./admin-sidebar";
import { AdminHeader } from "./admin-header";
import { Modal } from "./primitives";
function Workspace({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const { message, notify, shared } = useAdminDemo();
  return (
    <div className={`admin-app ${collapsed ? "ad-collapsed" : ""}`}>
      <a href="#admin-main" className="ad-skip">
        Skip to workspace
      </a>
      <aside className="ad-desktop-sidebar">
        <AdminSidebar
          collapsed={collapsed}
          onCollapse={() => setCollapsed(!collapsed)}
        />
      </aside>
      <div className="ad-workspace">
        <AdminHeader onMenu={() => setDrawer(true)} />
        <div className="ad-demo-banner">
          <span>
            <FlaskConical size={14} />
            <strong>{shared ? "Shared workspace" : "Demo workspace"}</strong>
            <span>
              {shared
                ? "Product and shop changes are saved on the server and shared across devices."
                : "Local demo · products and guide tools saved in this browser · no live Etsy connection"}
            </span>
          </span>
          <Link href="/">
            View public site <ArrowUpRight size={13} />
          </Link>
        </div>
        <main id="admin-main" className="ad-main">
          {children}
        </main>
        <footer className="ad-footer">
          <span>
            IXITRI Admin <span>·</span> UI preview
          </span>
          <span>Purchases happen exclusively on Etsy.</span>
        </footer>
      </div>
      {drawer && (
        <Modal title="Navigation" onClose={() => setDrawer(false)}>
          <AdminSidebar mobile onNavigate={() => setDrawer(false)} />
        </Modal>
      )}
      {message && (
        <div className="ad-toast">
          <span role="status">{message}</span>
          <button
            className="ad-icon-button"
            aria-label="Dismiss message"
            onClick={() => notify("")}
          >
            <X size={17} />
          </button>
        </div>
      )}
    </div>
  );
}
export function AdminShell({
  children,
  shared = false,
}: {
  children: ReactNode;
  shared?: boolean;
}) {
  return (
    <AdminDemoProvider shared={shared}>
      <Workspace>{children}</Workspace>
    </AdminDemoProvider>
  );
}

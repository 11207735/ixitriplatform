import type { ReactNode } from "react";
import { DashboardShell } from "./dashboard-shell";
import "../guide-dashboard.css";

export function GuideShell({ children }: { children: ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}

"use client";
import { Panel, EmptyState } from "./primitives";
export function PerformancePanel() {
  return (
    <Panel
      title="Referral traffic"
      subtitle="Referral visits and Etsy outbound clicks"
    >
      <EmptyState
        title="No tracking data available"
        description="Traffic tracking and conversion reporting are not implemented."
      />
    </Panel>
  );
}

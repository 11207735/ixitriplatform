"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { SharedGuideProvider } from "@/features/platform/guide-context";
import type { PlatformState } from "@/features/platform/store";
import { GuideShell } from "./guide-shell";

type Snapshot = { revision: number; state: PlatformState };

/** The retained layout loads private data once, outside HTML/RSC rendering.
 * No module-level private cache: every new mount uses the authenticated API.
 */
export function GuidePortal({ children }: { children: ReactNode }) {
  const { replace } = useRouter();
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    async function load() {
      setError(false);
      try {
        const response = await fetch("/api/guide/workspace", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (cancelled) return;
        if (response.status === 401) {
          replace("/guide/login?reason=session");
          return;
        }
        if (!response.ok) throw new Error("Workspace unavailable");
        const next: Snapshot = await response.json();
        if (!cancelled) setSnapshot(next);
      } catch {
        if (!cancelled) setError(true);
      }
    }
    void load();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [attempt, replace]);

  if (!snapshot)
    return (
      <main className="gd-shell">
        <div className="gd-container" role="status">
          <p>
            {error
              ? "Your dashboard is temporarily unavailable. Please try again."
              : "Loading your guide dashboard…"}
          </p>
          {error && (
            <button
              className="gd-primary"
              onClick={() => setAttempt(attempt + 1)}
            >
              Try again
            </button>
          )}
        </div>
      </main>
    );
  return (
    <SharedGuideProvider initial={snapshot}>
      <GuideShell>{children}</GuideShell>
    </SharedGuideProvider>
  );
}

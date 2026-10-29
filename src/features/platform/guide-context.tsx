"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { PlatformState } from "./store";
import { GuideMetricsProvider } from "./guide-metrics";
export const GuidePlatformContext = createContext<PlatformState | null>(null);
export function useSharedGuideMode() {
  return useContext(GuidePlatformContext) !== null;
}
export function SharedGuideProvider({
  initial,
  children,
}: {
  initial: { revision: number; state: PlatformState };
  children: ReactNode;
}) {
  const { replace } = useRouter();
  const [state, setState] = useState(initial.state);
  const [error, setError] = useState("");
  const [locked, setLocked] = useState(false);
  useEffect(() => {
    let cancelled = false,
      loading = false;
    let refreshRequested = false;
    let revision = initial.revision;
    const controller = new AbortController();
    async function refresh(invalidated = false) {
      if (document.hidden || cancelled) return;
      if (loading) {
        // Mutations must be rechecked after an in-flight read. Simultaneous
        // focus/visibility events already share that read.
        refreshRequested ||= invalidated;
        return;
      }
      loading = true;
      try {
        const response = await fetch("/api/guide/workspace", {
          cache: "no-store",
          signal: controller.signal,
          headers: {
            "If-None-Match": `"guide-${initial.state.selectedGuide}-${revision}"`,
          },
        });
        if (cancelled) return;
        if (response.status === 401) {
          setLocked(true);
          replace("/guide/login?reason=session");
          return;
        }
        if (response.status !== 304) {
          if (!response.ok) throw new Error();
          const next = await response.json();
          if (!cancelled && next.revision >= revision) {
            revision = next.revision;
            setState(next.state);
          }
        }
        if (!cancelled) setError("");
      } catch {
        if (!cancelled)
          setError(
            "Updates are temporarily unavailable. Showing the last saved dashboard.",
          );
      } finally {
        loading = false;
        if (refreshRequested && !cancelled) {
          refreshRequested = false;
          void refresh();
        }
      }
    }
    let lastResume = 0;
    const resume = () => {
      if (document.hidden || Date.now() - lastResume < 1000) return;
      lastResume = Date.now();
      void refresh();
    };
    const invalidate = () => void refresh(true);
    const timer = setInterval(resume, 10 * 60 * 60 * 1000);
    window.addEventListener("focus", resume);
    window.addEventListener("ixitri-guide-refresh", invalidate);
    window.addEventListener("online", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      cancelled = true;
      controller.abort();
      clearInterval(timer);
      window.removeEventListener("focus", resume);
      window.removeEventListener("ixitri-guide-refresh", invalidate);
      window.removeEventListener("online", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [initial.revision, initial.state.selectedGuide, replace]);
  if (locked)
    return (
      <main className="gd-container">
        <h1>Sign in to your guide dashboard</h1>
        <p>
          Your session ended. Enter your account password to continue. Guide
          sessions last 24 hours.
        </p>
        <Link prefetch={false} href="/guide/login">
          Sign in
        </Link>
      </main>
    );
  return (
    <GuidePlatformContext.Provider value={state}>
      {error && (
        <p role="status" className="gd-container">
          {error}
        </p>
      )}
      <GuideMetricsProvider guideId={state.selectedGuide}>
        {children}
      </GuideMetricsProvider>
    </GuidePlatformContext.Provider>
  );
}

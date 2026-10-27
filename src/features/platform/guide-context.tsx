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
  const router = useRouter();
  const [state, setState] = useState(initial.state);
  const [error, setError] = useState("");
  const [locked, setLocked] = useState(false);
  useEffect(() => {
    let cancelled = false,
      loading = false;
    let refreshRequested = false;
    let revision = initial.revision;
    const controller = new AbortController();
    async function refresh() {
      if (document.hidden || cancelled) return;
      if (loading) {
        refreshRequested = true;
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
          router.replace("/guide/login?reason=session");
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
    const resume = () => {
      void refresh();
    };
    const timer = setInterval(resume, 10 * 60 * 60 * 1000);
    window.addEventListener("focus", resume);
    window.addEventListener("ixitri-guide-refresh", resume);
    window.addEventListener("online", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      cancelled = true;
      controller.abort();
      clearInterval(timer);
      window.removeEventListener("focus", resume);
      window.removeEventListener("ixitri-guide-refresh", resume);
      window.removeEventListener("online", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [initial.revision, initial.state.selectedGuide, router]);
  if (locked)
    return (
      <main className="gd-container">
        <h1>Sign in to your guide dashboard</h1>
        <p>
          Your session ended. Enter your account password to continue. Guide
          sessions last 24 hours.
        </p>
        <Link href="/guide/login">Sign in</Link>
      </main>
    );
  return (
    <GuidePlatformContext.Provider value={state}>
      {error && (
        <p role="status" className="gd-container">
          {error}
        </p>
      )}
      {children}
    </GuidePlatformContext.Provider>
  );
}

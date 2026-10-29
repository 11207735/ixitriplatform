"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

type Metrics = { guideId: string; visits: number; clicks: number };
const GuideMetricsContext = createContext<Metrics | null>(null);
export const useGuideMetrics = () => useContext(GuideMetricsContext);

/** Poll only two counters, never the full dashboard or image-heavy catalog. */
export function GuideMetricsProvider({
  guideId,
  children,
}: {
  guideId: string;
  children: ReactNode;
}) {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  useEffect(() => {
    const abort = new AbortController();
    let cancelled = false;
    let loading = false;
    let etag = "";
    async function refresh() {
      if (cancelled || loading || document.hidden) return;
      loading = true;
      try {
        const response = await fetch("/api/guide/metrics", {
          cache: "no-store",
          headers: etag ? { "If-None-Match": etag } : {},
          signal: abort.signal,
        });
        if (cancelled || response.status === 304) return;
        if (response.status === 401) {
          setMetrics(null);
          window.dispatchEvent(new Event("ixitri-guide-refresh"));
          return;
        }
        if (!response.ok) return;
        const next: Metrics = await response.json();
        if (!cancelled && next.guideId === guideId) {
          etag = response.headers.get("etag") ?? "";
          setMetrics(next);
        }
      } catch {
        // Retain the last real counters during a transient connection failure.
      } finally {
        loading = false;
      }
    }
    const resume = () => void refresh();
    const timer = setInterval(resume, 4000);
    window.addEventListener("focus", resume);
    window.addEventListener("online", resume);
    document.addEventListener("visibilitychange", resume);
    void refresh();
    return () => {
      cancelled = true;
      abort.abort();
      clearInterval(timer);
      window.removeEventListener("focus", resume);
      window.removeEventListener("online", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [guideId]);
  return (
    <GuideMetricsContext.Provider
      value={metrics?.guideId === guideId ? metrics : null}
    >
      {children}
    </GuideMetricsContext.Provider>
  );
}

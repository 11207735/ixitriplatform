"use client";
import { useEffect, useRef, useState } from "react";

type Engagement = {
  likes: number;
  visits: number;
  liked: boolean;
  canLike: boolean;
  token: string | null;
};
export function useShopEngagement(code: string, enabled: boolean) {
  const [state, setState] = useState<Engagement | null>(null);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const version = useRef(0);
  const endpoint = `/api/storefront/${encodeURIComponent(code)}/engagement`;
  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    let reading = false;
    const abort = new AbortController();
    async function refresh() {
      if (
        reading ||
        busy.current ||
        document.hidden ||
        ("prerendering" in document && document.prerendering)
      )
        return;
      reading = true;
      const startedAt = version.current;
      try {
        const response = await fetch(endpoint, {
          cache: "no-store",
          signal: abort.signal,
        });
        if (response.ok && response.status !== 204) {
          const next = await response.json();
          if (!disposed && !busy.current && startedAt === version.current)
            setState(next);
        }
      } catch {
        /* Keep the last acknowledged state; never fabricate activity. */
      } finally {
        reading = false;
      }
    }
    void refresh();
    const timer = setInterval(() => void refresh(), 4000);
    const resume = () => void refresh();
    window.addEventListener("focus", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      disposed = true;
      abort.abort();
      clearInterval(timer);
      window.removeEventListener("focus", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [endpoint, enabled]);
  async function toggle() {
    if (!state?.canLike || !state.token || busy.current) return false;
    busy.current = true;
    version.current++;
    setPending(true);
    try {
      const liked = !state.liked;
      const write = (token: string) =>
        fetch(endpoint, {
          method: "PUT",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ liked, token }),
        });
      let response = await write(state.token);
      if (response.status === 403) {
        // Concurrent first-page requests can replace the initial visitor cookie.
        // Refresh its bound token once, keeping the original desired Like state.
        const refreshed = await fetch(endpoint, { cache: "no-store" });
        if (!refreshed.ok || refreshed.status === 204) throw new Error();
        const current: Engagement = await refreshed.json();
        setState(current);
        if (!current.canLike || !current.token) throw new Error();
        response = await write(current.token);
      }
      if (!response.ok) throw new Error();
      const result = await response.json();
      setState((previous) =>
        previous ? { ...previous, ...result } : previous,
      );
      return true;
    } catch {
      return false;
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return { state, pending, toggle };
}

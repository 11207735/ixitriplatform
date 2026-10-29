"use client";
import { useEffect, useState } from "react";
export function useAdminTraffic(shared: boolean) {
  const [traffic, setTraffic] = useState<{
    visits: number;
    clicks: number;
  } | null>(null);
  useEffect(() => {
    if (!shared) return;
    const abort = new AbortController();
    let loading = false;
    async function refresh() {
      if (document.hidden || loading) return;
      loading = true;
      try {
        const response = await fetch("/api/admin/traffic", {
          cache: "no-store",
          signal: abort.signal,
        });
        if (response.ok) setTraffic(await response.json());
      } catch {
        /* Retain the last saved counts. */
      } finally {
        loading = false;
      }
    }
    void refresh();
    const timer = setInterval(() => void refresh(), 4000);
    return () => {
      abort.abort();
      clearInterval(timer);
    };
  }, [shared]);
  return traffic;
}

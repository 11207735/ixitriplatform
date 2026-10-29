"use client";
import { useEffect } from "react";

// Document-scoped receipts survive React remounts, query changes and refreshes of
// the catalog. A real browser reload/new tab creates a new document and visit.
const documents = new WeakMap<
  Document,
  Map<string, { eventId: string; sent: boolean; pending: boolean }>
>();

export function useShopVisit(code: string, approved: boolean) {
  useEffect(() => {
    if (!approved) return;
    let visits = documents.get(document);
    if (!visits) documents.set(document, (visits = new Map()));
    let receipt = visits.get(code);
    if (!receipt) {
      receipt = { eventId: crypto.randomUUID(), sent: false, pending: false };
      visits.set(code, receipt);
    }
    const current = receipt;
    let disposed = false;
    let retries = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function track() {
      if (
        disposed ||
        current.sent ||
        current.pending ||
        document.hidden ||
        ("prerendering" in document && document.prerendering)
      )
        return;
      current.pending = true;
      try {
        const response = await fetch(
          `/api/storefront/${encodeURIComponent(code)}/visit`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ eventId: current.eventId }),
            cache: "no-store",
            keepalive: true,
          },
        );
        current.sent = response.ok;
      } catch {
        // Retrying the same receipt cannot add another visit in D1.
      } finally {
        current.pending = false;
        if (!current.sent && !disposed && retries++ < 2)
          timer = setTimeout(() => void track(), 1500);
      }
    }
    const resume = () => void track();
    document.addEventListener("visibilitychange", resume);
    document.addEventListener("prerenderingchange", resume);
    window.addEventListener("online", resume);
    // Defer one task so Strict Mode's effect replay can cancel the first attempt.
    timer = setTimeout(resume, 0);
    return () => {
      disposed = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
      document.removeEventListener("prerenderingchange", resume);
      window.removeEventListener("online", resume);
    };
  }, [code, approved]);
}

"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { parseStoreLocale } from "../rules";
import { shopCopy } from "../shop-copy";
import { useEffect, useState } from "react";
import type { SharedStorefrontSnapshot } from "../shared-contract";
import { GuideStorefront } from "./storefront";
import { useShopVisit } from "./shop-visit";

export function SharedStorefront({
  initial,
  referralCode = initial?.guide.referralCode ?? "",
  preferredLanguage = initial?.guide.preferredLanguage,
}: {
  initial?: SharedStorefrontSnapshot;
  referralCode?: string;
  preferredLanguage?: string;
}) {
  const params = useSearchParams();
  const pathname = usePathname();
  const ui =
    shopCopy[
      parseStoreLocale(params.get("lang") ?? undefined, preferredLanguage)
    ];
  const [snapshot, setSnapshot] = useState<
    SharedStorefrontSnapshot | null | undefined
  >(initial);
  // The document receipt is independent of catalog refreshes and dashboard polling.
  useShopVisit(
    referralCode,
    pathname.startsWith("/r/") && snapshot?.guide.status === "approved",
  );
  const [offline, setOffline] = useState(false);
  const initialRevision = initial?.revision;
  useEffect(() => {
    let cancelled = false;
    let inFlight = false;
    let bootstrapped = initialRevision !== undefined;
    let etag = initialRevision === undefined ? "" : `"shop-${initialRevision}"`;
    const abort = new AbortController();
    async function refresh() {
      // Fetch the initial document's catalog even in a hidden tab. Only ongoing
      // polling pauses; visit recording separately waits for visible activation.
      if (inFlight || (bootstrapped && document.hidden)) return;
      inFlight = true;
      try {
        const response = await fetch(
          `/api/storefront/${encodeURIComponent(referralCode)}`,
          {
            cache: "no-store",
            headers: etag ? { "If-None-Match": etag } : {},
            signal: abort.signal,
          },
        );
        if (cancelled) return;
        if (response.status === 404) {
          bootstrapped = true;
          setSnapshot(null);
          return;
        }
        if (response.status !== 304) {
          if (!response.ok) throw new Error("Store unavailable");
          const next = await response.json();
          if (cancelled) return;
          setSnapshot(next);
          etag = response.headers.get("etag") ?? "";
        }
        bootstrapped = true;
        setOffline(false);
      } catch {
        if (!cancelled) setOffline(true);
      } finally {
        inFlight = false;
      }
    }
    const timer = setInterval(() => {
      void refresh();
    }, 2000);
    const resume = () => {
      void refresh();
    };
    window.addEventListener("focus", resume);
    window.addEventListener("online", resume);
    document.addEventListener("visibilitychange", resume);
    void refresh();
    return () => {
      cancelled = true;
      clearInterval(timer);
      abort.abort();
      window.removeEventListener("focus", resume);
      window.removeEventListener("online", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [referralCode, initialRevision]);
  if (snapshot === undefined)
    return (
      <main className="sf-container sf-empty" role="status">
        <p>{offline ? ui.offline : ui.loading}</p>
      </main>
    );
  if (snapshot === null)
    return (
      <main className="sf-container sf-empty">
        <h1>{ui.shopUnavailable}</h1>
      </main>
    );
  return (
    <>
      {offline && (
        <p className="ix-shop-connection" role="status">
          {ui.offline}
        </p>
      )}
      <GuideStorefront
        guide={snapshot.guide}
        products={snapshot.products}
        categories={[]}
        sharedSnapshot={snapshot}
      />
    </>
  );
}

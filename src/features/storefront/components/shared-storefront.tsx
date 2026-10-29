"use client";
import { useSearchParams } from "next/navigation";
import { parseStoreLocale } from "../rules";
import { shopCopy } from "../shop-copy";
import { useEffect, useState } from "react";
import type { SharedStorefrontSnapshot } from "../shared-contract";
import { GuideStorefront } from "./storefront";
import { useShopVisit } from "./shop-visit";

export function SharedStorefront({
  initial,
}: {
  initial: SharedStorefrontSnapshot;
}) {
  const params = useSearchParams();
  const ui =
    shopCopy[
      parseStoreLocale(
        params.get("lang") ?? undefined,
        initial.guide.preferredLanguage,
      )
    ];
  useShopVisit(initial.guide.referralCode, initial.guide.status === "approved");
  const [snapshot, setSnapshot] = useState<SharedStorefrontSnapshot | null>(
    initial,
  );
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    let cancelled = false;
    let inFlight = false;
    let etag = `"shop-${initial.revision}"`;
    const abort = new AbortController();
    async function refresh() {
      if (inFlight || document.hidden) return;
      inFlight = true;
      try {
        const response = await fetch(
          `/api/storefront/${encodeURIComponent(initial.guide.referralCode)}`,
          {
            cache: "no-store",
            headers: { "If-None-Match": etag },
            signal: abort.signal,
          },
        );
        if (cancelled) return;
        if (response.status === 404) {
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
  }, [initial.guide.referralCode, initial.revision]);
  if (!snapshot)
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

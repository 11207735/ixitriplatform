"use client";
import { useState, type ReactNode } from "react";
import { Copy, Check, ArrowUpRight } from "lucide-react";
import type { StoreLocale, StorefrontProduct, StorefrontGuide } from "../types";
import { storefrontMessages } from "../messages";
export function CopyPromoButton({
  code,
  locale,
}: {
  code: string;
  locale: StoreLocale;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const m = storefrontMessages[locale];
  return (
    <div className="sf-copy-control">
      <button
        className="sf-button sf-button-secondary"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(code);
            setState("copied");
          } catch {
            setState("failed");
          }
        }}
      >
        {state === "copied" ? <Check size={16} /> : <Copy size={16} />}{" "}
        {state === "copied" ? m.copied : m.copy}
      </button>
      <span
        role="status"
        className={state === "copied" ? "sr-only" : undefined}
      >
        {state === "failed" ? m.copyFailed : state === "copied" ? m.copied : ""}
      </span>
    </div>
  );
}
export function EtsyProductLink({
  product,
  guide,
  locale,
  label,
}: {
  label?: ReactNode;
  product: StorefrontProduct;
  guide: StorefrontGuide;
  locale: StoreLocale;
}) {
  const m = storefrontMessages[locale];
  return product.etsyAvailable ? (
    <a
      className="sf-button sf-button-primary"
      href={`/out/${product.id}?ref=${guide.referralCode}&lang=${locale}`}
      target="_blank"
      rel="noopener noreferrer"
    >
      {label ?? m.view}
      <ArrowUpRight size={17} />
    </a>
  ) : (
    <div className="sf-etsy-unavailable">
      <button className="sf-button sf-button-primary" disabled>
        {label ?? m.view}
        <ArrowUpRight size={17} />
      </button>
      <small>{m.unavailable}</small>
    </div>
  );
}

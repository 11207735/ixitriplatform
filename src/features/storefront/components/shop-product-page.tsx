"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  Heart,
  Info,
  PencilLine,
  Printer,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
} from "lucide-react";
import type { ShopProduct } from "./ixitri-mobile-shop";
import { Artwork } from "@/features/products/artwork";

export function ShopProductPage({
  product,
  guideId,
  language,
  onBack,
  onCheckout,
  backgroundImage,
  brandName = "IXITRI",
}: {
  product: ShopProduct;
  guideId: string;
  language: string;
  onBack: () => void;
  onCheckout?: () => void;
  backgroundImage?: string;
  brandName?: string;
}) {
  const [saved, setSaved] = useState(false);
  const [shared, setShared] = useState(false);
  const [status, setStatus] = useState("");
  const title = useRef<HTMLHeadingElement>(null);
  const saveKey = `ixitri-saved-${guideId}-${product.id}`;
  const isCanva =
    product.productType !== "physical" && /canva/i.test(product.subtitle);
  const features = isCanva
    ? [
        { icon: Download, label: "Instant Download" },
        { icon: PencilLine, label: "Editable in Canva" },
        { icon: Printer, label: "Print at Home" },
      ]
    : [
        {
          icon: Download,
          label:
            product.productType === "physical"
              ? "Physical Item"
              : "Digital Download",
        },
        { icon: Info, label: "Details on Etsy" },
        { icon: ShoppingBag, label: "Buy on Etsy" },
      ];

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        setSaved(localStorage.getItem(saveKey) === "true");
      } catch {
        /* Saving is optional. */
      }
    });
    title.current?.focus({ preventScroll: true });
    return () => cancelAnimationFrame(frame);
  }, [saveKey]);

  function toggleSaved() {
    try {
      localStorage.setItem(saveKey, String(!saved));
      setSaved(!saved);
      setStatus(
        saved
          ? "Product removed from saved items."
          : "Product saved on this device.",
      );
    } catch {
      setStatus("Saving is unavailable on this device.");
    }
  }

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({
          title: product.title,
          url: window.location.href,
        });
        setStatus("Product shared.");
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setShared(true);
        setStatus("Product link copied.");
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError"))
        setStatus(`Share this product: ${window.location.href}`);
    }
  }

  return (
    <main
      className="ix-product-page"
      lang={language}
      data-product-id={product.id}
      style={
        backgroundImage
          ? ({
              "--ix-background-image": `url(${JSON.stringify(backgroundImage)})`,
            } as CSSProperties)
          : undefined
      }
    >
      <div className="ix-product-shell">
        <header className="ix-product-header">
          <button
            className="ix-product-icon"
            type="button"
            aria-label="Back to guide shop"
            onClick={onBack}
          >
            <ArrowLeft />
          </button>
          <div className="ix-product-brand" aria-label={brandName}>
            <span>{brandName}</span>
            <small>THE IMMORTAL STAR</small>
          </div>
          <div className="ix-product-tools">
            <button
              className="ix-product-icon"
              type="button"
              aria-label={saved ? "Remove saved product" : "Save product"}
              aria-pressed={saved}
              onClick={toggleSaved}
            >
              <Heart fill={saved ? "currentColor" : "none"} />
            </button>
            <button
              className="ix-product-icon"
              type="button"
              aria-label={shared ? "Product link copied" : "Share product"}
              onClick={share}
            >
              {shared ? <Check /> : <Share2 />}
            </button>
          </div>
        </header>
        <figure className="ix-product-figure">
          {product.productType === "physical" ? (
            <div className="ix-product-art ix-product-art--physical">
              <Artwork
                src={product.image}
                alt={product.title}
                crop={product.imageCrop}
              />
            </div>
          ) : (
            <div
              className="ix-product-art ix-product-book"
              data-testid="open-book-preview"
            >
              <div className="ix-product-book-page ix-product-book-left">
                <Artwork
                  src={product.image}
                  alt={product.title}
                  crop={product.imageCrop}
                />
              </div>
              <div
                className="ix-product-book-page ix-product-book-right"
                aria-hidden="true"
              >
                <Artwork
                  src={product.gallery?.[1]?.src ?? product.image}
                  alt=""
                  crop={product.gallery?.[1]?.crop ?? product.imageCrop}
                />
                <span>{product.title}</span>
                <div className="ix-product-book-lines" />
              </div>
              <span className="ix-product-book-spine" aria-hidden="true" />
            </div>
          )}
        </figure>
        <section className="ix-product-copy" aria-labelledby="ix-product-title">
          <span className="ix-product-kind">
            {product.productType === "physical"
              ? "Physical Item"
              : "Digital Download"}
          </span>
          <h1 id="ix-product-title" ref={title} tabIndex={-1}>
            {product.title}
          </h1>
          <p>{product.description}</p>
          {product.rating !== undefined && (
            <div
              className="ix-product-reviews"
              aria-label={`${product.rating} out of 5${product.reviewCount ? `, ${product.reviewCount} reviews` : ""}`}
            >
              <span aria-hidden="true">
                {Array.from({ length: 5 }, (_, index) => (
                  <Star key={index} fill="currentColor" strokeWidth={0} />
                ))}
              </span>
              <span>
                {product.rating}
                {product.reviewCount ? ` (${product.reviewCount} reviews)` : ""}
              </span>
            </div>
          )}
        </section>
        <div className="ix-product-features" aria-label="Product features">
          {features.map(({ icon: Icon, label }) => (
            <div key={label}>
              <Icon strokeWidth={1.2} />
              <span>{label}</span>
            </div>
          ))}
        </div>
        <div className="ix-product-purchase">
          {product.etsyHref ? (
            <a
              className="ix-product-etsy"
              href={product.etsyHref}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="ix-product-etsy-mark" aria-hidden="true">
                E
              </span>
              <span>Buy on Etsy</span>
              <ArrowRight aria-hidden="true" />
            </a>
          ) : (
            <button
              className="ix-product-etsy"
              type="button"
              disabled={!onCheckout}
              onClick={onCheckout}
              aria-describedby={
                !onCheckout ? "ix-product-unavailable" : undefined
              }
            >
              <span className="ix-product-etsy-mark" aria-hidden="true">
                E
              </span>
              <span>Buy on Etsy</span>
              <ArrowRight aria-hidden="true" />
            </button>
          )}
          {!product.etsyHref && !onCheckout && (
            <p id="ix-product-unavailable" className="ix-product-unavailable">
              This product’s Etsy listing is not available yet.
            </p>
          )}
        </div>
        <p className="ix-product-trust">
          <ShieldCheck strokeWidth={1.3} />
          Secure &amp; trusted purchase via Etsy
        </p>
        <span className="sr-only" role="status">
          {status}
        </span>
      </div>
    </main>
  );
}

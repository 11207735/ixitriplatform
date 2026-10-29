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
import { shopCopy } from "../shop-copy";
import { parseStoreLocale } from "../rules";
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
  const locale = parseStoreLocale(language);
  const ui = shopCopy[locale];
  const [saved, setSaved] = useState(false);
  const [shared, setShared] = useState(false);
  const [feedback, setFeedback] = useState({ locale, message: "" });
  const status = feedback.locale === locale ? feedback.message : "";
  const setStatus = (message: string) => setFeedback({ locale, message });
  const title = useRef<HTMLHeadingElement>(null);
  const saveKey = `ixitri-saved-${guideId}-${product.id}`;
  const isCanva =
    product.productType !== "physical" && /canva/i.test(product.subtitle);
  const features = isCanva
    ? [
        { icon: Download, label: ui.instant },
        { icon: PencilLine, label: ui.canva },
        { icon: Printer, label: ui.print },
      ]
    : [
        {
          icon: Download,
          label: product.productType === "physical" ? ui.physical : ui.digital,
        },
        { icon: Info, label: ui.detailsEtsy },
        { icon: ShoppingBag, label: ui.buyEtsy },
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
      setStatus(saved ? ui.productRemoved : ui.productSaved);
    } catch {
      setStatus(ui.savingUnavailable);
    }
  }

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({
          title: product.title,
          url: window.location.href,
        });
        setStatus(ui.productShared);
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setShared(true);
        setStatus(ui.linkCopied);
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError"))
        setStatus(`${ui.shareProduct}: ${window.location.href}`);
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
            aria-label={ui.back}
            onClick={onBack}
          >
            <ArrowLeft />
          </button>
          <div className="ix-product-brand" aria-label={brandName}>
            <span>{brandName}</span>
            <small>{ui.brandTagline}</small>
          </div>
          <div className="ix-product-tools">
            <button
              className="ix-product-icon"
              type="button"
              aria-label={saved ? ui.unsaveProduct : ui.saveProduct}
              aria-pressed={saved}
              onClick={toggleSaved}
            >
              <Heart fill={saved ? "currentColor" : "none"} />
            </button>
            <button
              className="ix-product-icon"
              type="button"
              aria-label={shared ? ui.linkCopied : ui.shareProduct}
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
            {product.productType === "physical" ? ui.physical : ui.digital}
          </span>
          <h1 id="ix-product-title" ref={title} tabIndex={-1}>
            {product.title}
          </h1>
          <p>{product.description}</p>
          {product.rating !== undefined && (
            <div
              className="ix-product-reviews"
              aria-label={`${new Intl.NumberFormat(locale).format(product.rating)} ${ui.outOf} 5${product.reviewCount ? `, ${product.reviewCount} ${ui.reviews}` : ""}`}
            >
              <span aria-hidden="true">
                {Array.from({ length: 5 }, (_, index) => (
                  <Star key={index} fill="currentColor" strokeWidth={0} />
                ))}
              </span>
              <span>
                {new Intl.NumberFormat(locale).format(product.rating)}
                {product.reviewCount
                  ? ` (${product.reviewCount} ${ui.reviews})`
                  : ""}
              </span>
            </div>
          )}
        </section>
        <div className="ix-product-features" aria-label={ui.features}>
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
              <span>{ui.buyEtsy}</span>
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
              <span>{ui.buyEtsy}</span>
              <ArrowRight aria-hidden="true" />
            </button>
          )}
          {!product.etsyHref && !onCheckout && (
            <p id="ix-product-unavailable" className="ix-product-unavailable">
              {ui.etsyUnavailable}
            </p>
          )}
        </div>
        <p className="ix-product-trust">
          <ShieldCheck strokeWidth={1.3} />
          {ui.trust}
        </p>
        <span className="sr-only" role="status">
          {status}
        </span>
      </div>
    </main>
  );
}

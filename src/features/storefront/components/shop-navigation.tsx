"use client";
import { useEffect, useRef } from "react";
import { Mail, Star } from "lucide-react";

export function ShopNavigation({
  onHelp,
  onProducts,
  onShowcase,
  labels,
}: {
  onHelp: () => void;
  onProducts: () => void;
  onShowcase: () => void;
  labels: {
    help: string;
    products: string;
    showcase: string;
    navigation: string;
  };
}) {
  const dock = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = dock.current;
    if (!element) return;
    let lastY = window.scrollY;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      if (window.scrollY === lastY) return;
      lastY = window.scrollY;
      element.dataset.scrolling = "true";
      clearTimeout(timer);
      timer = setTimeout(() => {
        delete element.dataset.scrolling;
      }, 240);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      clearTimeout(timer);
      delete element.dataset.scrolling;
    };
  }, []);
  return (
    <nav ref={dock} className="ix-mobile-dock" aria-label={labels.navigation}>
      <button type="button" onClick={onHelp} aria-label={labels.help}>
        <Mail />
      </button>
      <button
        type="button"
        onClick={onProducts}
        aria-label={labels.products}
        className="ix-dock-primary"
      >
        <Star />
      </button>
      <button type="button" onClick={onShowcase} aria-label={labels.showcase}>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="18" height="18" rx="4" />
          <path d="M3 9h18M8 3l3 6m4-6 3 6" />
          <path d="m10 12 6 3.5-6 3.5v-7Z" fill="currentColor" stroke="none" />
        </svg>
      </button>
    </nav>
  );
}

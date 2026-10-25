"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  Check,
  ChevronRight,
  Copy,
  Gift,
  Globe,
  Heart,
  MessageCircle,
  Mail,
  ShoppingBag,
  ShoppingCart,
  Star,
  X,
} from "lucide-react";
import type { CatalogImage } from "@/features/products/catalog";
import { guideShopProducts } from "@/features/products/guide-shop-defaults";
import {
  isProductVideoSource,
  productPreviewVideo,
} from "@/features/products/preview-video";
import { Artwork } from "@/features/products/artwork";
import { whatsappBusinessUrl } from "@/config/ixitri-shop";
import { parseStoreLocale } from "../rules";
import { shopCopy } from "../shop-copy";
import { ShopProductPage } from "./shop-product-page";
import { ShopNavigation } from "./shop-navigation";
import { ShopReelPlayer, type ProductReel } from "./shop-reel-player";
import type { PublicShopCollection } from "../shared-contract";

export interface ShopAvatar {
  src: string;
  crop?: {
    x: number;
    y: number;
    size: number;
    sourceWidth: number;
    sourceHeight?: number;
  };
}
export interface ShopProfile {
  id: string;
  name: string;
  subtitle: string;
  avatar?: ShopAvatar;
  likes?: number;
  views?: number;
  verified: boolean;
}
export interface ShopProduct {
  previewVideo?: string;
  etsyHref?: string;
  localOnly?: boolean;
  productType?: "digital" | "physical";
  id: string;
  title: string;
  image: string;
  imageCrop?: CatalogImage["crop"];
  description: string;
  subtitle: string;
  price: string;
  rating?: number;
  reviewCount?: string;
  promoCode: string;
  categoryId: string;
  destinations: string[];
  travelTypes: string[];
  gallery?: { src: string; alt: string; crop?: CatalogImage["crop"] }[];
}
export interface ShopReel {
  id: string;
  title: string;
  poster: string;
  videoSrc?: string;
}
export interface IXITRIMobileShopProps {
  profile?: ShopProfile;
  featuredProduct?: ShopProduct | null;
  catalog?: ShopProduct[];
  collections?: PublicShopCollection[];
  supportEmail?: string;
  backgroundImage?: string;
  brandName?: string;
  reels?: ShopReel[];
  whatsappUrl?: string;
  onBuy?: (product: ShopProduct) => void;
  onLikeChange?: (liked: boolean) => void;
  language?: string;
  onLanguageChange?: (language: string) => void;
}

// Existing standalone preview fixtures; guide routes supply their own records.
export const demoProfile: ShopProfile = {
  id: "nourdine-preview",
  name: "Nourdine",
  subtitle: "Digital Product Creator, Scrapbook Lover And Travel & Design",
  verified: false,
};
export const demoCatalog: ShopProduct[] = guideShopProducts.map((product) => ({
  id: product.id,
  localOnly: true,
  productType: product.productType,
  title: product.title,
  image: product.image.src,
  imageCrop: product.image.crop,
  description: product.description,
  subtitle: product.subtitle ?? "Digital Download",
  price: new Intl.NumberFormat("en", {
    style: "currency",
    currency: product.price.currency,
  }).format(product.price.amountMinor / 100),
  promoCode: "",
  categoryId: product.category,
  destinations: product.destinations ?? [],
  travelTypes: [],
  gallery: product.gallery,
  previewVideo: productPreviewVideo(product),
}));
export const demoFeaturedProduct = demoCatalog[0];
const faq = [
  {
    question: "What is included in the product?",
    answer:
      "Check the product details and the connected seller listing for the exact files, sizes, delivery, and usage license before buying.",
  },
  {
    question: "Can I request a custom design?",
    answer:
      "Describe the destination, occasion, and style you have in mind. Copy your request or send it through the creator’s configured WhatsApp Business contact.",
  },
  {
    question: "How do I use my promo code?",
    answer:
      "Copy your guide’s assigned code and enter it at checkout. The seller confirms whether the coupon is active and applies to your order.",
  },
];
function whatsappLink(value: string | undefined, message: string) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      !["wa.me", "api.whatsapp.com", "www.whatsapp.com"].includes(url.hostname)
    )
      return null;
    url.searchParams.set("text", message);
    return url.toString();
  } catch {
    return null;
  }
}
function Avatar({ profile }: { profile: ShopProfile }) {
  const crop = profile.avatar?.crop;
  return (
    <div className="ix-avatar-ring">
      {profile.avatar ? (
        <div className="ix-avatar-image">
          <Artwork
            src={profile.avatar.src}
            alt={`${profile.name} profile`}
            crop={
              crop
                ? {
                    x: crop.x,
                    y: crop.y,
                    width: crop.size,
                    height: crop.size,
                    sourceWidth: crop.sourceWidth,
                    sourceHeight: crop.sourceHeight ?? crop.sourceWidth,
                  }
                : undefined
            }
          />
        </div>
      ) : (
        <span
          role="img"
          aria-label={`${profile.name} profile`}
          className="ix-avatar-initials"
        >
          {profile.name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0])
            .join("")}
        </span>
      )}
    </div>
  );
}
function Rating({ product }: { product: ShopProduct }) {
  if (product.rating === undefined) return null;
  return (
    <div
      className="ix-product-rating"
      aria-label={`${product.rating} out of 5${product.reviewCount ? `, ${product.reviewCount} reviews` : ""}`}
    >
      <span className="ix-stars" aria-hidden="true">
        {Array.from({ length: 5 }, (_, index) => (
          <Star fill="currentColor" strokeWidth={0} key={index} />
        ))}
      </span>
      <span>
        {product.rating}
        {product.reviewCount ? ` (${product.reviewCount})` : ""}
      </span>
    </div>
  );
}
function ProductCard({
  product,
  onOpen,
  compact = false,
}: {
  product: ShopProduct;
  onOpen: () => void;
  compact?: boolean;
}) {
  const cardCrop = product.imageCrop
    ? {
        ...product.imageCrop,
        y:
          product.imageCrop.y +
          Math.max(
            0,
            product.imageCrop.height - product.imageCrop.width / 2.2,
          ) *
            0.25,
        height: Math.min(
          product.imageCrop.height,
          product.imageCrop.width / 2.2,
        ),
      }
    : undefined;
  return (
    <button
      type="button"
      className={`ix-shop-product-card${compact ? " ix-result-card" : ""}`}
      data-home-product-id={compact ? undefined : product.id}
      data-result-id={compact ? product.id : undefined}
      aria-label={`Open ${product.title}`}
      onClick={onOpen}
    >
      <div className="ix-category-art">
        <Artwork src={product.image} crop={cardCrop} alt={product.title} />
      </div>
      <div className="ix-home-product-label">
        <span>
          <strong>{product.title}</strong>
          <small>
            {compact ? product.price : product.subtitle.split("|")[0].trim()}
          </small>
        </span>
        <span className="ix-category-arrow" aria-hidden="true">
          <ChevronRight />
        </span>
      </div>
    </button>
  );
}

export default function IXITRIMobileShop({
  profile = demoProfile,
  featuredProduct = demoFeaturedProduct,
  catalog,
  collections = [],
  supportEmail,
  backgroundImage,
  brandName = "IXITRI",
  reels = [],
  whatsappUrl = whatsappBusinessUrl,
  onBuy,
  onLikeChange,
  language = "en",
  onLanguageChange,
}: IXITRIMobileShopProps) {
  const pathname = usePathname();
  const router = useRouter();
  const params = useSearchParams();
  const locale = parseStoreLocale(params.get("lang") ?? language);
  const ui = shopCopy[locale];
  const products =
    catalog ??
    (featuredProduct === demoFeaturedProduct
      ? demoCatalog
      : featuredProduct
        ? [featuredProduct]
        : []);
  const [liked, setLiked] = useState(false);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("");
  const [copied, setCopied] = useState(false);
  const [panel, setPanel] = useState<
    "help" | "language" | "catalog" | "product" | "showcase" | null
  >(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [collectionId, setCollectionId] = useState("all");
  const selectedCollection = collections.find(
    (collection) => collection.id === collectionId,
  );
  const [destination, setDestination] = useState("all");
  const [travelType, setTravelType] = useState("all");
  const [request, setRequest] = useState("");
  const [selectedProductId, setSelectedProductId] = useState(
    featuredProduct?.id,
  );
  const selectedProduct = products.find(
    (product) => product.id === selectedProductId,
  );
  const [galleryIndex, setGalleryIndex] = useState(0);
  const modal = useRef<HTMLDialogElement>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const likeKey = `ixitri-like-${profile.id}`;
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        setLiked(
          (localStorage.getItem(likeKey) ??
            localStorage.getItem(`ixitri-follow-${profile.id}`)) === "true",
        );
      } catch {
        /* Likes are optional. */
      }
      setReady(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [likeKey, profile.id]);
  useEffect(() => () => clearTimeout(copyTimer.current), []);
  useEffect(() => {
    if (!panel) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [panel]);
  const results = products.filter(
    (product) =>
      (!selectedCollection ||
        selectedCollection.productIds.includes(product.id)) &&
      (category === "all" || product.categoryId === category) &&
      `${product.title} ${product.description} ${product.destinations.join(" ")}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()) &&
      (destination === "all" || product.destinations.includes(destination)) &&
      (travelType === "all" || product.travelTypes.includes(travelType)),
  );
  const categories = [
    ...new Set(products.map((product) => product.categoryId)),
  ];
  const destinations = [
    ...new Set(products.flatMap((product) => product.destinations)),
  ];
  const travelTypes = [
    ...new Set(products.flatMap((product) => product.travelTypes)),
  ];
  const productReels: ProductReel[] = [
    ...products.flatMap((product) =>
      product.previewVideo && isProductVideoSource(product.previewVideo)
        ? [
            {
              id: product.id,
              title: product.title,
              videoSrc: product.previewVideo,
              poster: product.imageCrop ? undefined : product.image,
            },
          ]
        : [],
    ),
    ...reels.flatMap((reel) =>
      reel.videoSrc && isProductVideoSource(reel.videoSrc)
        ? [{ ...reel, id: `reel:${reel.id}`, videoSrc: reel.videoSrc }]
        : [],
    ),
  ];
  const gallery = selectedProduct?.gallery?.length
    ? selectedProduct.gallery
    : selectedProduct
      ? [
          {
            src: selectedProduct.image,
            alt: selectedProduct.title,
            crop: selectedProduct.imageCrop,
          },
        ]
      : [];
  const displayedImage = gallery[Math.min(galleryIndex, gallery.length - 1)];
  const contactLink = whatsappLink(
    whatsappUrl,
    request.trim() ||
      `Hello ${profile.name}, I’d like help with a custom design.`,
  );
  const panelTitle =
    panel === "help"
      ? ui.helpTitle
      : panel === "language"
        ? ui.language
        : panel === "showcase"
          ? ui.showcase
          : panel === "product"
            ? (selectedProduct?.title ?? ui.catalog)
            : ui.catalog;
  function open(value: NonNullable<typeof panel>) {
    setPanel(value);
    modal.current?.showModal();
  }
  function close() {
    modal.current?.close();
    setPanel(null);
  }
  function showProduct(product: ShopProduct) {
    setSelectedProductId(product.id);
    setGalleryIndex(0);
    open("product");
  }
  function browse() {
    setCategory("all");
    setCollectionId("all");
    setDestination("all");
    setTravelType("all");
    setSearch("");
    open("catalog");
  }
  function buy(product: ShopProduct) {
    close();
    const next = new URLSearchParams(params.toString());
    next.delete("product");
    next.delete("previewProduct");
    next.set(product.localOnly ? "previewProduct" : "product", product.id);
    next.set("view", "product");
    router.push(`${pathname}?${next}`, { scroll: true });
  }
  async function copyCode() {
    if (!featuredProduct?.promoCode) return;
    try {
      await navigator.clipboard.writeText(featuredProduct.promoCode);
      setCopied(true);
      setStatus(ui.promoCopied);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2200);
    } catch {
      setStatus(`${ui.clipboard} ${featuredProduct.promoCode}.`);
    }
  }
  function like() {
    const next = !liked;
    try {
      localStorage.setItem(likeKey, String(next));
      setLiked(next);
      onLikeChange?.(next);
      setStatus(next ? ui.saved : ui.removed);
    } catch {
      setStatus(ui.unavailable);
    }
  }
  const formatCount = (value: number | undefined) =>
    value === undefined
      ? "—"
      : new Intl.NumberFormat(locale, {
          notation: "compact",
          maximumFractionDigits: 1,
        }).format(value);
  if (params.get("view") === "product") {
    const id = params.get("previewProduct") ?? params.get("product");
    const product =
      products.find((item) => item.id === id) ?? (!id ? featuredProduct : null);
    if (product)
      return (
        <ShopProductPage
          key={product.id}
          product={product}
          guideId={profile.id}
          language={locale}
          backgroundImage={backgroundImage}
          brandName={brandName}
          onBack={() => {
            const next = new URLSearchParams(params.toString());
            next.delete("view");
            router.push(`${pathname}${next.size ? `?${next}` : ""}`);
          }}
          onCheckout={onBuy ? () => onBuy(product) : undefined}
        />
      );
  }
  return (
    <div
      className="ixitri-mobile-app ix-shop"
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
    >
      <main
        className="ix-shop-shell"
        aria-label="IXITRI creator shop"
        data-profile-id={profile.id}
      >
        <a href="#ixitri-products" className="ix-skip">
          Skip to products
        </a>
        <div className="ix-shop-hero">
          <div className="ix-profile-block">
            <header className="ix-shop-header">
              <span className="ix-shop-brand">{brandName}</span>
              <nav
                className="ix-desktop-navigation"
                aria-label="Shop shortcuts"
              >
                <button type="button" onClick={() => open("help")}>
                  {ui.contact}
                </button>
                <button type="button" onClick={browse}>
                  {ui.star}
                </button>
                <button type="button" onClick={() => open("showcase")}>
                  {ui.preview}
                </button>
              </nav>
              <button
                type="button"
                className="ix-language-button"
                aria-label={ui.language}
                onClick={() => open("language")}
              >
                <Globe />
              </button>
            </header>
            <section
              id="ixitri-creator"
              className="ix-profile"
              data-testid="creator-profile"
              aria-label="Creator profile"
            >
              <Avatar profile={profile} />
              <div className="ix-profile-stats">
                <p>
                  <strong>{formatCount(profile.likes)}</strong>{" "}
                  <span>{ui.likes}</span>
                </p>
                <p>
                  <strong>{formatCount(profile.views)}</strong>{" "}
                  <span>{ui.views}</span>
                </p>
              </div>
              <div className="ix-profile-name">
                <h1>{profile.name}</h1>
                {profile.verified && (
                  <BadgeCheck
                    className="ix-verified"
                    aria-label="Verified creator"
                    fill="currentColor"
                  />
                )}
              </div>
              {profile.subtitle && (
                <p className="ix-profile-bio">{profile.subtitle}</p>
              )}
              <div className="ix-profile-actions">
                <button
                  type="button"
                  className="ix-pill"
                  disabled={!ready}
                  aria-pressed={liked}
                  onClick={like}
                >
                  <Heart fill={liked ? "currentColor" : "none"} />
                  {liked ? ui.liked : ui.like}
                </button>
                <button
                  type="button"
                  className="ix-pill"
                  onClick={() => open("help")}
                >
                  <MessageCircle />
                  {ui.help}
                </button>
              </div>
            </section>
          </div>
          {featuredProduct ? (
            <section
              id="ixitri-featured"
              className="ix-featured"
              data-testid="featured-product"
              data-product-id={featuredProduct.id}
              aria-label="Featured product"
            >
              <button
                type="button"
                className="ix-featured-art"
                aria-label={`View ${featuredProduct.title}`}
                onClick={() => showProduct(featuredProduct)}
              >
                <Artwork
                  src={featuredProduct.image}
                  crop={featuredProduct.imageCrop}
                  alt={featuredProduct.title}
                  className="ix-cover-image"
                />
              </button>
              <div className="ix-featured-copy">
                <h2>
                  {featuredProduct.title === "Morocco Scrapbook Template" ? (
                    <>
                      Morocco <br />
                      Scrapbook Template
                    </>
                  ) : (
                    featuredProduct.title
                  )}
                </h2>
                <p className="ix-product-meta">
                  {featuredProduct.subtitle.split("|").map((line) => (
                    <span key={line}>{line.trim()}</span>
                  ))}
                </p>
                <Rating product={featuredProduct} />
                <button
                  type="button"
                  className="ix-pill ix-buy"
                  onClick={() => buy(featuredProduct)}
                >
                  <ShoppingCart />
                  {ui.buy} <span>{featuredProduct.price}</span>
                </button>
                {featuredProduct.promoCode && (
                  <button
                    type="button"
                    className="ix-pill ix-promo"
                    onClick={copyCode}
                  >
                    {copied ? <Check /> : <Copy />}
                    <span>{copied ? ui.copied : ui.promo}</span>
                    <Gift />
                  </button>
                )}
              </div>
            </section>
          ) : (
            <section
              className="ix-featured ix-empty"
              aria-label="Shop products"
            >
              <ShoppingBag />
              <h2>{ui.empty}</h2>
              <p>{ui.emptyNote}</p>
              <button
                type="button"
                className="ix-pill"
                onClick={() => open("help")}
              >
                {ui.help}
              </button>
            </section>
          )}
        </div>
        <section
          id="ixitri-products"
          className="ix-categories"
          aria-label={ui.products}
        >
          <div className="ix-categories-header">
            <div className="ix-categories-heading">
              <svg viewBox="0 0 32 38" aria-hidden="true">
                <path
                  d="M5 12h22l4 23a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2l4-23Z"
                  fill="currentColor"
                  stroke="none"
                />
                <path
                  d="M10 14V8a6 6 0 0 1 12 0v6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <circle cx="10" cy="16" r="1.4" fill="white" stroke="none" />
                <circle cx="22" cy="16" r="1.4" fill="white" stroke="none" />
              </svg>
              <h2>{ui.products}</h2>
            </div>
            <button type="button" className="ix-view-all" onClick={browse}>
              {ui.viewAll}
              <ChevronRight />
            </button>
          </div>
          <div
            className="ix-home-product-grid"
            aria-label="Available shop products"
          >
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onOpen={() => showProduct(product)}
              />
            ))}
          </div>
          {!products.length && <p className="ix-empty-note">{ui.emptyNote}</p>}
        </section>
        <ShopNavigation
          onHelp={() => open("help")}
          onProducts={browse}
          onShowcase={() => open("showcase")}
          labels={{
            help: ui.help,
            products: ui.products,
            showcase: ui.showcase,
          }}
        />
        <p className="ix-status" role="status">
          {status}
        </p>
        <dialog
          ref={modal}
          className={`ix-shop-dialog${panel === "showcase" ? " ix-reel-dialog" : ""}`}
          aria-label={panelTitle}
          onClose={() => setPanel(null)}
        >
          <header className="ix-dialog-header">
            <h2>{panelTitle}</h2>
            <button type="button" aria-label={ui.close} onClick={close}>
              <X />
            </button>
          </header>
          {panel === "language" && (
            <label className="ix-field">
              {ui.language}
              <select
                aria-label={ui.language}
                value={locale}
                onChange={(event) => {
                  const next = event.target.value;
                  if (onLanguageChange) onLanguageChange(next);
                  else {
                    const query = new URLSearchParams(params.toString());
                    query.set("lang", next);
                    router.push(`${pathname}?${query}`, { scroll: false });
                  }
                  close();
                }}
              >
                <option value="en">English</option>
                <option value="fr">Français</option>
                <option value="es">Español</option>
                <option value="ar">العربية</option>
              </select>
            </label>
          )}
          {panel === "help" && (
            <div className="ix-dialog-content">
              <label className="ix-field">
                {ui.request}
                <textarea
                  placeholder="A destination, an occasion, a style…"
                  value={request}
                  onChange={(event) => setRequest(event.target.value)}
                />
              </label>
              {contactLink ? (
                <a
                  className="ix-pill"
                  href={contactLink}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle />
                  {ui.whatsapp}
                </a>
              ) : (
                <p>{ui.contactMissing}</p>
              )}
              {supportEmail &&
                /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail) && (
                  <a className="ix-pill" href={`mailto:${supportEmail}`}>
                    <Mail />
                    {supportEmail}
                  </a>
                )}
              <button
                type="button"
                className="ix-pill"
                disabled={!request.trim()}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      `${brandName} custom design request for ${profile.name}: ${request}`,
                    );
                    setStatus("Design request copied.");
                  } catch {
                    setStatus(
                      "Clipboard unavailable. Select your request text to copy it.",
                    );
                  }
                }}
              >
                {ui.copyRequest}
              </button>
              <h3>{ui.faq}</h3>
              {faq.map((item) => (
                <details key={item.question}>
                  <summary>{item.question}</summary>
                  <p>{item.answer}</p>
                </details>
              ))}
            </div>
          )}
          {panel === "catalog" && (
            <div className="ix-dialog-content">
              <label className="ix-field">
                {ui.search}
                <input
                  type="search"
                  aria-label={ui.search}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
              <div className="ix-catalog-filters">
                {collections.length > 0 && (
                  <label className="ix-field">
                    {ui.collection}
                    <select
                      aria-label={ui.collection}
                      value={selectedCollection?.id ?? "all"}
                      onChange={(event) => setCollectionId(event.target.value)}
                    >
                      <option value="all">{ui.all}</option>
                      {collections.map((collection) => (
                        <option key={collection.id} value={collection.id}>
                          {collection.title}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="ix-field">
                  {ui.category}
                  <select
                    aria-label="Filter by category"
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                  >
                    <option value="all">{ui.all}</option>
                    {categories.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
                {destinations.length > 0 && (
                  <label className="ix-field">
                    {ui.destination}
                    <select
                      aria-label="Filter by destination"
                      value={destination}
                      onChange={(event) => setDestination(event.target.value)}
                    >
                      <option value="all">{ui.allDestinations}</option>
                      {destinations.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </label>
                )}
                {travelTypes.length > 0 && (
                  <label className="ix-field">
                    {ui.travel}
                    <select
                      aria-label="Filter by travel type"
                      value={travelType}
                      onChange={(event) => setTravelType(event.target.value)}
                    >
                      <option value="all">{ui.allTravel}</option>
                      {travelTypes.map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
              {selectedCollection && (
                <section className="ix-catalog-collection">
                  {selectedCollection.image && (
                    <Artwork
                      src={selectedCollection.image}
                      alt={selectedCollection.title}
                    />
                  )}
                  <h3>{selectedCollection.title}</h3>
                  <p>{selectedCollection.description}</p>
                </section>
              )}
              <div className="ix-dialog-product-grid">
                {results.map((product) => (
                  <ProductCard
                    key={product.id}
                    compact
                    product={product}
                    onOpen={() => showProduct(product)}
                  />
                ))}
              </div>
              {!results.length && <p>{ui.noResults}</p>}
            </div>
          )}
          {panel === "product" && selectedProduct && (
            <div className="ix-dialog-content">
              <Artwork
                key={`${selectedProduct.id}-${displayedImage?.src ?? selectedProduct.image}`}
                src={displayedImage?.src ?? selectedProduct.image}
                crop={displayedImage?.crop}
                alt={displayedImage?.alt ?? selectedProduct.title}
                className="ix-gallery-main"
              />
              {gallery.length > 1 && (
                <div className="ix-gallery-thumbnails">
                  {gallery.map((image, index) => (
                    <button
                      type="button"
                      key={`${image.src}-${index}`}
                      aria-label={`Product image ${index + 1}`}
                      aria-pressed={galleryIndex === index}
                      onClick={() => setGalleryIndex(index)}
                    >
                      <Artwork
                        src={image.src}
                        crop={image.crop}
                        alt={image.alt}
                      />
                    </button>
                  ))}
                </div>
              )}
              <p>{selectedProduct.description}</p>
              <p>{selectedProduct.subtitle}</p>
              <Rating product={selectedProduct} />
              <button
                type="button"
                className="ix-pill ix-buy"
                onClick={() => buy(selectedProduct)}
              >
                <ShoppingCart />
                {ui.buy} {selectedProduct.price}
              </button>
            </div>
          )}
          {panel === "product" && !selectedProduct && (
            <p className="ix-empty-note">{ui.productUnavailable}</p>
          )}
          {panel === "showcase" && (
            <ShopReelPlayer
              reels={productReels}
              initialId={featuredProduct?.id}
              language={locale}
            />
          )}
          {status && (
            <p className="ix-dialog-status" role="status">
              {status}
            </p>
          )}
        </dialog>
      </main>
    </div>
  );
}

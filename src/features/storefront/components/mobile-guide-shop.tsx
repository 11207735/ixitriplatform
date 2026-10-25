"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  BadgeCheck,
  BookOpen,
  Check,
  CircleHelp,
  Globe2,
  Sparkle,
  Star,
  UserRoundPlus,
  X,
  ArrowUpRight,
} from "lucide-react";
import type { StorefrontGuide, StorefrontProduct, StoreLocale } from "../types";
import { storefrontMessages } from "../messages";
import { ProductImage } from "@/features/products/product-image";
import { GuideAvatar, Price, productCopy } from "./storefront-presenters";
import { CopyPromoButton, EtsyProductLink } from "./storefront-controls";

const messages = {
  en: {
    followers: "Followers",
    reviews: "Reviews",
    follow: "Follow",
    following: "Following",
    about: "About IXITRI",
    home: "Guide profile",
    product: "Product",
    close: "Close",
    title: "Morocco Scrapbook",
    places: "Marrakech & Agafay",
    code: "A little Morocco to keep.",
    codeNote: "Your guide’s promo code",
    view: "View",
    saved: "Following saved on this device.",
    removed: "Follow removed from this device.",
    sample: "Sample rating",
    storage: "Device storage unavailable.",
  },
  fr: {
    followers: "Abonnés",
    reviews: "Avis",
    follow: "Suivre",
    following: "Abonné",
    about: "À propos d’IXITRI",
    home: "Profil du guide",
    product: "Produit",
    close: "Fermer",
    title: "Carnet du Maroc",
    places: "Marrakech et Agafay",
    code: "Un peu de Maroc à garder.",
    codeNote: "Le code promo de votre guide",
    view: "Voir",
    saved: "Abonnement enregistré sur cet appareil.",
    removed: "Abonnement supprimé de cet appareil.",
    sample: "Note illustrative",
    storage: "Stockage indisponible.",
  },
  es: {
    followers: "Seguidores",
    reviews: "Reseñas",
    follow: "Seguir",
    following: "Siguiendo",
    about: "Acerca de IXITRI",
    home: "Perfil del guía",
    product: "Producto",
    close: "Cerrar",
    title: "Álbum de Marruecos",
    places: "Marrakech y Agafay",
    code: "Un poco de Marruecos para guardar.",
    codeNote: "El código de tu guía",
    view: "Ver",
    saved: "Seguimiento guardado en este dispositivo.",
    removed: "Seguimiento eliminado de este dispositivo.",
    sample: "Nota de muestra",
    storage: "Almacenamiento no disponible.",
  },
  ar: {
    followers: "المتابعون",
    reviews: "التقييمات",
    follow: "متابعة",
    following: "متابَع",
    about: "عن IXITRI",
    home: "ملف الدليل",
    product: "المنتج",
    close: "إغلاق",
    title: "ألبوم ذكريات المغرب",
    places: "مراكش وصحراء أغفاي",
    code: "ذكريات المغرب لتبقى معك.",
    codeNote: "الرمز الترويجي لدليلك",
    view: "عرض",
    saved: "تم حفظ المتابعة على هذا الجهاز.",
    removed: "تم إلغاء المتابعة على هذا الجهاز.",
    sample: "تقييم توضيحي",
    storage: "التخزين غير متاح.",
  },
};

export function MobileGuideShop({
  guide,
  product,
  locale,
  about,
  onLanguageChange,
  ready,
}: {
  guide: StorefrontGuide;
  ready: boolean;
  product?: StorefrontProduct;
  locale: StoreLocale;
  about: { title: string; text: string };
  onLanguageChange: (value: string) => void;
}) {
  const ui = messages[locale];
  const m = storefrontMessages[locale];
  const [following, setFollowing] = useState(false);
  const [status, setStatus] = useState("");
  const [panel, setPanel] = useState<"about" | "product" | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const followKey = `ixitri-guide-follow-${guide.referralCode}`;
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        setFollowing(localStorage.getItem(followKey) === "true");
      } catch {
        /* The profile works when storage is unavailable. */
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [followKey]);
  const copy = product ? productCopy(product, locale) : null;
  const image =
    product?.id === "IX-P101"
      ? {
          src: "/storefront/morocco-scrapbook.png",
          alt: "Marrakech and Agafay Morocco scrapbook supplied by the user",
          kind: "catalog_photo" as const,
        }
      : product?.image;
  function openPanel(value: "about" | "product") {
    setPanel(value);
    dialog.current?.showModal();
  }
  function closePanel() {
    dialog.current?.close();
    setPanel(null);
  }
  return (
    <main className="sf-mobile-shop" id="mobile-storefront-main" tabIndex={-1}>
      <a className="sf-skip" href="#mobile-storefront-main">
        {ui.product}
      </a>
      <section className="sf-mobile-profile" aria-label={ui.home}>
        <div className="sf-mobile-topline">
          <span>IXITRI</span>
          <label>
            <Globe2 size={12} />
            <select
              aria-label="Mobile storefront language"
              disabled={!ready}
              value={locale}
              onChange={(event) => onLanguageChange(event.target.value)}
            >
              <option value="en">EN</option>
              <option value="fr">FR</option>
              <option value="es">ES</option>
              <option value="ar">AR</option>
            </select>
          </label>
        </div>
        <div className="sf-mobile-profile-stats">
          <div className="sf-mobile-stat">
            <strong>
              {new Intl.NumberFormat(locale, {
                notation: "compact",
                maximumFractionDigits: 1,
              }).format((guide.followerCount ?? 0) + (following ? 1 : 0))}
            </strong>
            <span>{ui.followers}</span>
          </div>
          <div className="sf-mobile-avatar-ring">
            <GuideAvatar guide={guide} />
          </div>
          <div className="sf-mobile-stat">
            <strong>
              {(guide.reviewRating ?? 4.5).toFixed(1)}
              <Star size={13} fill="currentColor" />
            </strong>
            <span>{ui.reviews}</span>
            {guide.reviewRating === undefined && <small>{ui.sample}</small>}
          </div>
        </div>
        <div className="sf-mobile-name">
          <strong>{guide.name}</strong>
          {guide.status === "approved" && (
            <BadgeCheck size={15} fill="currentColor" aria-label={m.approved} />
          )}
        </div>
        <p className="sf-mobile-bio">
          {guide.city}, Morocco <span>·</span> {ui.places}
        </p>
        <div className="sf-mobile-profile-actions">
          <button
            type="button"
            aria-pressed={following}
            disabled={!ready}
            onClick={() => {
              const next = !following;
              try {
                localStorage.setItem(followKey, String(next));
                setFollowing(next);
                setStatus(next ? ui.saved : ui.removed);
              } catch {
                setStatus(ui.storage);
              }
            }}
          >
            {following ? <Check size={15} /> : <UserRoundPlus size={15} />}
            {following ? ui.following : ui.follow}
          </button>
          <button type="button" onClick={() => openPanel("about")}>
            <ArrowUpRight size={15} />
            {ui.about}
          </button>
        </div>
        <span className="sf-mobile-follow-status sr-only" role="status">
          {status}
        </span>
      </section>
      {product && copy && image ? (
        <>
          <article
            className="sf-mobile-product"
            data-mobile-product-id={product.id}
          >
            <div className="sf-mobile-product-copy">
              <div className="sf-mobile-mini-guide">
                <GuideAvatar guide={guide} />
                <span>
                  {guide.name}
                  <BadgeCheck size={10} fill="currentColor" />
                </span>
              </div>
              <h1>{product.id === "IX-P101" ? ui.title : copy.title}</h1>
              <p>{copy.description}</p>
              <EtsyProductLink
                product={product}
                guide={guide}
                locale={locale}
                label={
                  <>
                    <span>{ui.view}</span>
                    <Price product={product} locale={locale} />
                  </>
                }
              />
            </div>
            <button
              type="button"
              className="sf-mobile-product-image"
              aria-label={ui.product}
              onClick={() => openPanel("product")}
            >
              <ProductImage image={image} width={620} height={620} priority />
              <span>
                <BookOpen size={11} />
                {m[product.productType]}
              </span>
            </button>
          </article>
          <section className="sf-mobile-promo" aria-label={ui.codeNote}>
            <div>
              <span className="sf-mobile-promo-kicker">
                <Sparkle size={12} />
                {ui.codeNote}
              </span>
              <h2>{ui.code}</h2>
              <strong dir="ltr">{guide.promoCode}</strong>
              <CopyPromoButton code={guide.promoCode} locale={locale} />
            </div>
            <div className="sf-mobile-promo-art" aria-hidden="true">
              <svg
                width="92"
                height="92"
                viewBox="0 0 120 120"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient
                    id="sf-metal-edge"
                    x1="0"
                    y1="0"
                    x2="1"
                    y2="1"
                  >
                    <stop stopColor="#e4e8df" />
                    <stop offset=".4" stopColor="#697361" />
                    <stop offset="1" stopColor="#2b3424" />
                  </linearGradient>
                  <linearGradient
                    id="sf-metal-face"
                    x1="0"
                    y1="0"
                    x2="1"
                    y2="1"
                  >
                    <stop stopColor="#e3e8dd" />
                    <stop offset="1" stopColor="#404b37" />
                  </linearGradient>
                </defs>
                <path
                  d="M60 6 78 42 114 60 78 78 60 114 42 78 6 60 42 42Z"
                  fill="url(#sf-metal-edge)"
                />
                <path d="M60 17 65 55 60 66 54 55Z" fill="#f2f4ec" />
                <path
                  d="M60 17 54 55 18 60 43 43Z"
                  fill="url(#sf-metal-face)"
                />
                <path d="M18 60 54 55 60 66 43 78Z" fill="#414c37" />
                <path d="M60 66 102 60 78 43 65 55Z" fill="#313b29" />
                <path
                  d="M60 66 65 55 102 60 78 78Z"
                  fill="url(#sf-metal-face)"
                />
                <path d="M60 66 78 78 60 103Z" fill="#e5eade" />
                <path d="M60 66 60 103 43 78Z" fill="#56614a" />
              </svg>
            </div>
          </section>
        </>
      ) : (
        <div className="sf-mobile-empty">
          <BookOpen size={25} />
          <p>{m.empty}</p>
        </div>
      )}
      <p className="sf-mobile-preview-note">
        {m.demo} · {m.unverified}
      </p>
      <nav className="sf-mobile-dock" aria-label="Guide shop navigation">
        <button
          type="button"
          aria-label={ui.about}
          aria-pressed={panel === "about"}
          onClick={() => openPanel("about")}
        >
          <CircleHelp size={23} />
        </button>
        <button
          type="button"
          className="sf-mobile-dock-star"
          aria-label={ui.home}
          aria-pressed={panel === null}
          onClick={() => {
            closePanel();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          <Sparkle size={27} fill="currentColor" strokeWidth={1} />
        </button>
        <button
          type="button"
          aria-label={ui.product}
          aria-pressed={panel === "product"}
          disabled={!product}
          onClick={() => openPanel("product")}
        >
          <BookOpen size={22} />
        </button>
      </nav>
      <dialog
        ref={dialog}
        className="sf-mobile-dialog"
        aria-label={panel === "product" ? ui.product : ui.about}
        onClose={() => setPanel(null)}
      >
        <button
          type="button"
          className="sf-mobile-dialog-close"
          aria-label={ui.close}
          onClick={closePanel}
        >
          <X size={19} />
        </button>
        {panel === "about" ? (
          <>
            <Image
              src="/marketplace/ixitri-studio.png"
              alt="IXITRI creative studio with travel journals and scrapbook pages"
              width={600}
              height={400}
            />
            <div className="sf-mobile-dialog-copy">
              <span>ABOUT IXITRI</span>
              <h2>{about.title}</h2>
              <p>{about.text}</p>
            </div>
          </>
        ) : product && copy && image ? (
          <>
            <ProductImage image={image} width={620} height={620} />
            <div className="sf-mobile-dialog-copy">
              <span>{ui.places}</span>
              <h2>{product.id === "IX-P101" ? ui.title : copy.title}</h2>
              <p>{copy.description}</p>
              <Price product={product} locale={locale} />
              <EtsyProductLink
                product={product}
                guide={guide}
                locale={locale}
              />
              <p className="sf-mobile-dialog-note">{m.footerNote}</p>
            </div>
          </>
        ) : null}
      </dialog>
    </main>
  );
}

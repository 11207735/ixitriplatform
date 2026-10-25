"use client";
import Image from "next/image";
import { usePlatform } from "@/features/platform/store";
import { getShopProducts } from "@/features/platform/shop-catalog";
import {
  ArrowRight,
  Lightbulb,
  Files,
  Heart,
  Flower2,
  Sprout,
  Sparkles,
} from "lucide-react";
import { ReferralLink as Link } from "./referral-link";
import { HomeIntro } from "@/features/platform/home-intro";
import { getPublicProducts } from "@/features/products/repository";
import { shopCategories } from "./categories";
import { EditorialCard } from "./editorial-card";
import { Botanical } from "./botanical";
import { PlatformName } from "@/features/platform/home-intro";

export function AboutEditorial({ page = false }: { page?: boolean }) {
  const Heading = page ? "h1" : "h2";
  return (
    <section className="pw-about" aria-label="About IXITRI">
      <figure className="pw-studio">
        <Image
          src="/marketplace/ixitri-studio.png"
          alt="Illustrative Moroccan creative workspace with printed travel journals, scrapbook pages, and natural materials"
          fill
          sizes="(max-width: 700px) 100vw, 39vw"
        />
        <figcaption>Illustrative studio imagery</figcaption>
      </figure>
      <div className="pw-about-copy">
        <p className="pw-eyebrow">ABOUT IXITRI</p>
        <Heading>
          Curated with Care.
          <br />
          Made for Creative Souls.
        </Heading>
        <p>
          IXITRI creates meaningful digital designs inspired by travel,
          imagination, and the moments worth remembering. Each collection is
          made to help turn creativity into something personal.
        </p>
        <div className="pw-about-values">
          <span>
            <Flower2 />
            Original
            <br />
            Creations
          </span>
          <span>
            <Sparkles />
            Thoughtfully
            <br />
            Curated
          </span>
          <span>
            <Sprout />
            Creative
            <br />
            Freedom
          </span>
          <span>
            <Heart />
            Made to
            <br />
            Remember
          </span>
        </div>
        <Link href={page ? "/products" : "/about"} className="pw-button">
          {page ? "EXPLORE THE COLLECTION" : "OUR STORY"}
          <ArrowRight size={17} />
        </Link>
      </div>
      <div className="pw-about-art" aria-hidden="true">
        <div className="pw-paper-note">
          <span>
            For the stories
            <br />
            you tell. For the
            <br />
            moments you keep.
          </span>
          <Botanical />
        </div>
        <Botanical className="pw-large-branch" />
      </div>
    </section>
  );
}

export function EditorialHome({
  referral,
  language = "all",
}: {
  referral?: string;
  language?: string;
}) {
  const state = usePlatform();
  const products = getPublicProducts(getShopProducts(state, "platform"));
  const picks = products.filter((product) => product.featured);
  return (
    <div className="pw-reference-home">
      <section className="pw-hero" aria-label="The IXITRI collection">
        <div className="pw-hero-photo">
          <Image
            src="/marketplace/ixitri-reference-hero.png"
            alt="Golden afternoon light on a wooden desk with linen books, a dark ceramic cup, an open notebook and a fountain pen"
            fill
            priority
            sizes="100vw"
          />
        </div>
        <HomeIntro />
        <span className="pw-hero-motto" aria-hidden="true">
          CREATE
          <br />
          KEEP
          <br />
          SHARE
          <br />
          REMEMBER
        </span>
      </section>
      <section className="pw-idea-strip" aria-label="Our design philosophy">
        <div>
          <Lightbulb size={44} strokeWidth={1} aria-hidden="true" />
          <span>
            <strong>ONE IDEA</strong>
            <small>
              A story. A memory.
              <br />
              Something worth keeping.
            </small>
          </span>
        </div>
        <ArrowRight
          className="pw-idea-arrow"
          size={80}
          strokeWidth={0.8}
          aria-hidden="true"
        />
        <div>
          <Files size={44} strokeWidth={1} aria-hidden="true" />
          <span>
            <strong>ENDLESS POSSIBILITIES</strong>
            <small>
              Thoughtful designs.
              <br />
              Yours to make personal.
            </small>
          </span>
        </div>
      </section>
      <section
        className="pw-categories"
        aria-labelledby="shop-category-heading"
      >
        <div className="pw-reference-heading">
          <h2 id="shop-category-heading">The Collections</h2>
          <span>FIND YOUR INSPIRATION</span>
        </div>
        <div className="pw-category-grid">
          {shopCategories.map((category) => (
            <Link
              key={category.slug}
              href={`/categories/${category.slug}`}
              className={`pw-category pw-category-${category.slug}`}
            >
              <span className="pw-category-image">
                <Image
                  src={category.image}
                  alt={`${category.name} — illustrative collection preview`}
                  width={400}
                  height={400}
                  sizes="(max-width: 700px) 45vw, (max-width: 1000px) 30vw, 19vw"
                />
              </span>
              <h3>{category.name}</h3>
            </Link>
          ))}
        </div>
        <div className="pw-custom-collections">
          {state.collections
            .filter(
              (collection) =>
                collection.owner === "platform" && collection.active,
            )
            .map((collection) => (
              <Link key={collection.id} href={`/collections/${collection.id}`}>
                {collection.title} <ArrowRight size={14} />
              </Link>
            ))}
        </div>
      </section>
      <section className="pw-noteworthy" aria-labelledby="noteworthy-heading">
        <div className="pw-reference-heading">
          <h2 id="noteworthy-heading">New &amp; Noteworthy</h2>
          <Link href="/products">
            VIEW ALL PRODUCTS <ArrowRight size={18} />
          </Link>
        </div>
        <div className="pw-product-grid">
          {products.map((product) => (
            <EditorialCard
              key={product.id}
              product={product}
              referral={referral}
              language={language}
            />
          ))}
        </div>
      </section>
      {picks.length > 0 && (
        <section className="pw-reference-picks" aria-labelledby="edit-heading">
          <div className="pw-reference-heading">
            <h2 id="edit-heading">The IXITRI Edit</h2>
            <span>EDITOR’S PICKS</span>
          </div>
          <div className="pw-product-grid">
            {picks.map((product) => (
              <EditorialCard
                key={product.id}
                product={product}
                referral={referral}
                language={language}
              />
            ))}
          </div>
        </section>
      )}
      <section
        className="pw-reference-closing"
        aria-label="Made for your stories"
      >
        <Image
          src="/marketplace/ixitri-reference-landscape.png"
          alt="Illustrative golden mountain valley framed by dark botanical leaves"
          fill
          sizes="100vw"
        />
        <p className="pw-closing-quote">
          Same inspiration.
          <br />
          Different stories.
          <br />
          Beautiful possibilities.
        </p>
        <div className="pw-closing-brand">
          <PlatformName />
          <small>THE IMMORTAL STAR</small>
        </div>
        <p className="pw-closing-quote">
          More memories.
          <br />
          More creativity.
          <br />
          Made to be yours.
        </p>
        <span className="pw-closing-caption">
          DESIGNS FOR THE STORIES YOU TELL
        </span>
      </section>
    </div>
  );
}

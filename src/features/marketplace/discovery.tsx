"use client";
import { useState } from "react";
import { ArrowRight, Search, SlidersHorizontal, X } from "lucide-react";
import {
  discoveryCategories,
  type PublicProduct,
} from "@/features/products/repository";
import { MarketplaceCard } from "./card";
export function Discovery({
  products,
  referral,
  initial = {},
}: {
  products: PublicProduct[];
  referral?: string;
  initial?: {
    type?: string;
    category?: string;
    destination?: string;
    lang?: string;
  };
}) {
  const [category, setCategory] = useState(initial.category ?? "All Products");
  const [destination, setDestination] = useState(initial.destination ?? "all");
  const [language, setLanguage] = useState(
    ["en", "fr", "es"].includes(initial.lang?.toLowerCase() ?? "")
      ? initial.lang!.toUpperCase()
      : "all",
  );
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("featured");
  function reset() {
    setCategory("All Products");
    setDestination("all");
    setLanguage("all");
    setSearch("");
    setSort("featured");
  }
  const results = products
    .filter(
      (p) =>
        (!["digital", "physical"].includes(initial.type ?? "") ||
          p.productType === initial.type) &&
        (category === "All Products" ||
          p.category === category ||
          p.discoveryCategory === category ||
          (category === "Instagram Templates" &&
            ["Instagram Stories", "Instagram Posts"].includes(p.category)) ||
          (category === "Clothing Designs" &&
            ["T-shirt Designs", "Hoodie Designs"].includes(p.category))) &&
        (destination === "all" || p.destinations?.includes(destination)) &&
        (language === "all" ||
          p.productType === "physical" ||
          p.languages.includes(language as "EN")) &&
        `${p.title} ${p.description} ${p.category} ${p.destinations?.join(" ")} ${Object.values(
          p.translations ?? {},
        )
          .map((t) => t.title)
          .join(" ")}`
          .toLowerCase()
          .includes(search.toLowerCase().trim()),
    )
    .sort((a, b) =>
      sort === "low"
        ? a.price.amountMinor - b.price.amountMinor
        : sort === "high"
          ? b.price.amountMinor - a.price.amountMinor
          : sort === "newest"
            ? b.createdAt.localeCompare(a.createdAt)
            : Number(!!b.featured) - Number(!!a.featured),
    );
  const active =
    category !== "All Products" ||
    destination !== "all" ||
    language !== "all" ||
    search ||
    sort !== "featured";
  return (
    <section
      className="mp-discovery"
      id="discover"
      aria-label="Product discovery"
    >
      <div className="mp-discovery-heading">
        <div>
          <p className="mp-kicker">THE CURATED COLLECTION</p>
          <h2>
            Find your next <em>creative project.</em>
          </h2>
        </div>
        <p>
          Made to download.
          <br />
          Ready to make your own.
        </p>
      </div>
      <div className="mp-categories" aria-label="Product categories">
        {[
          ...new Set([
            ...discoveryCategories,
            ...products.map((product) => product.category),
          ]),
        ].map((c) => (
          <button
            key={c}
            aria-pressed={category === c}
            onClick={() => setCategory(c)}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="mp-filters">
        <span className="cr-digital-label">
          {products.some((p) => p.productType === "physical")
            ? "Digital & physical designs"
            : "Digital downloads"}
        </span>
        <label className="mp-search">
          <Search size={17} />
          <input
            id="market-search"
            aria-label="Search products"
            placeholder="Search papers, templates, and design files…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <label>
          <span className="mp-sr">Product language</span>
          <select
            aria-label="Product language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            <option value="all">All Languages</option>
            <option value="EN">English</option>
            <option value="FR">Français</option>
            <option value="ES">Español</option>
          </select>
        </label>
        <label className="mp-sort">
          <SlidersHorizontal size={14} />
          <select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="featured">Featured</option>
            <option value="newest">Newest</option>
            <option value="low">Price: Low to High</option>
            <option value="high">Price: High to Low</option>
          </select>
        </label>
      </div>
      <div className="mp-result-meta">
        <span role="status">
          {results.length} thoughtfully selected finds
          {destination !== "all" ? ` · ${destination}` : ""}
        </span>
        <span>Sample collection · illustrative imagery & prices</span>
        {active && (
          <button onClick={reset}>
            Clear Filters <X size={12} />
          </button>
        )}
      </div>
      {results.length ? (
        <div className="mp-masonry">
          {results.map((p) => (
            <MarketplaceCard
              key={p.id}
              product={p}
              referral={referral}
              language={language}
            />
          ))}
        </div>
      ) : (
        <div className="mp-empty">
          <span>✧</span>
          <h3>A new discovery is just around the corner.</h3>
          <p>
            Try another search or clear your filters to explore the collection.
          </p>
          <button onClick={reset}>
            Clear Filters <ArrowRight size={16} />
          </button>
        </div>
      )}
    </section>
  );
}

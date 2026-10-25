import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import type { Product } from "@/domain/types";
import { formatMoney } from "@/lib/format";
export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="product-card">
      <div className={`product-art ${product.accent}`}>
        <span className="art-location">
          <MapPin size={12} /> {product.city}
        </span>
        <div className="book-cover">
          <span>THE IXITRI COLLECTION</span>
          <strong>{product.city}</strong>
          <i>
            A little closer
            <br />
            to the extraordinary.
          </i>
          <span>DIGITAL EDITION · 01</span>
        </div>
        <span className="art-caption">A new perspective, in your pocket.</span>
      </div>
      <div className="product-content">
        <p className="eyebrow">{product.category} · Digital download</p>
        <h3>{product.title}</h3>
        <p className="muted">{product.subtitle}</p>
        <div className="product-bottom">
          <span>
            {formatMoney(product.price)} <small>sample price</small>
          </span>
          <Link href="/r/GUIDE_ABDE">
            Explore <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
}

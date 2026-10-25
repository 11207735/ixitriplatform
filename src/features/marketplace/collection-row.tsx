import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MarketplaceCard } from "./card";
import type { PublicProduct } from "@/features/products/repository";
export function CollectionRow({
  title,
  description,
  products,
  href,
  referral,
  language,
}: {
  title: string;
  description: string;
  products: PublicProduct[];
  href: string;
  referral?: string;
  language?: string;
}) {
  return (
    <section className="cr-collection" data-product-count={products.length}>
      <div className="cr-row-heading">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <div className="cr-row-actions">
          <Link href={href}>
            View all <ArrowRight size={15} />
          </Link>
        </div>
      </div>
      <div className="cr-product-track">
        {products.map((product) => (
          <MarketplaceCard
            key={product.id}
            product={product}
            referral={referral}
            language={language}
          />
        ))}
      </div>
    </section>
  );
}

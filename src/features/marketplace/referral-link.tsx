"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, type ComponentProps } from "react";
import { normalizeGuideCode } from "@/features/referrals/codes";
/** Preserve candidate context; server pages validate guide eligibility before attribution. */
function ContextLink(props: ComponentProps<typeof Link>) {
  const query = useSearchParams();
  const code = normalizeGuideCode(query.get("ref") ?? "");
  let href = props.href;
  if (
    typeof href === "string" &&
    href.startsWith("/") &&
    !href.startsWith("//")
  ) {
    const next = new URL(href, "https://ixitri.invalid");
    if (
      [
        "/",
        "/about",
        "/digital-products",
        "/physical-products",
        "/canva-templates",
        "/activities",
      ].includes(next.pathname) ||
      next.pathname.startsWith("/products") ||
      next.pathname.startsWith("/categories/") ||
      next.pathname.startsWith("/collections/") ||
      next.pathname.startsWith("/preview/products/")
    ) {
      if (code) next.searchParams.set("ref", code);
      const language = query.get("lang");
      if (language && !next.searchParams.has("lang"))
        next.searchParams.set("lang", language);
      href = next.pathname + next.search + next.hash;
    }
  }
  return <Link {...props} href={href} />;
}
export function ReferralLink(props: ComponentProps<typeof Link>) {
  return (
    <Suspense fallback={<Link {...props} />}>
      <ContextLink {...props} />
    </Suspense>
  );
}

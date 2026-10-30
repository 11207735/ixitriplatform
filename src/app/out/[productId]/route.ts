import {
  readSharedPlatformView,
  recordGuideTraffic,
  sharedStorageEnabled,
} from "@/features/platform/server-database";
import { getGuideStoreProducts } from "@/features/platform/shop-catalog";
import { NextResponse } from "next/server";
import {
  getStorefrontGuide,
  getApprovedEtsyDestination,
} from "@/features/storefront/server";
import { parseStoreLocale } from "@/features/storefront/rules";
import { storefrontMessages } from "@/features/storefront/messages";
import { isOutboundNavigation } from "@/features/storefront/traffic-requests";
import { isPreviewVisitor } from "@/features/storefront/preview-visitor";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Robots-Tag": "noindex, nofollow",
  "X-IXITRI-Tracking": "unavailable",
};
const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!,
  );
export async function GET(
  request: Request,
  { params }: { params: Promise<{ productId: string }> },
) {
  return outbound(request, (await params).productId);
}
// Explicit HEAD avoids Next's GET fallback producing an outbound click.
export async function HEAD() {
  return new Response(null, { status: 204, headers });
}
async function outbound(
  request: Request,
  productId: string,
  attempt = 0,
): Promise<Response> {
  const shared = sharedStorageEnabled() ? await readSharedPlatformView() : null;
  const catalog = shared?.state.products ?? [];
  const query = new URL(request.url).searchParams;
  if (
    query.get("source") === "public" &&
    query.getAll("source").length === 1 &&
    !query.has("ref") &&
    query.getAll("lang").length <= 1 &&
    [...query.keys()].every((key) => ["source", "lang"].includes(key)) &&
    /^IX-[A-Z0-9-]{3,30}$/.test(productId)
  ) {
    const product = catalog.find(
      (item) => item.id === productId && item.status === "active",
    );
    if (!product)
      return Response.json(
        { error: "Active product not found." },
        { status: 404, headers },
      );
    const destination = getApprovedEtsyDestination(product);
    if (destination)
      return NextResponse.redirect(destination, { status: 307, headers });
    return Response.json(
      {
        error:
          "This product has no approved Etsy listing. No purchase or referral was recorded.",
        productPath: `/products/${product.slug}`,
      },
      { status: 503, headers },
    );
  }
  if (
    !/^IX-[A-Z0-9-]{3,30}$/.test(productId) ||
    query.getAll("ref").length !== 1 ||
    [...query.keys()].some(
      (key) => !["ref", "lang", "preview"].includes(key),
    ) ||
    query.getAll("lang").length > 1 ||
    query.getAll("preview").length > 1 ||
    (query.has("preview") && query.get("preview") !== "1")
  )
    return Response.json(
      { error: "Invalid outbound request." },
      { status: 400, headers },
    );
  const source = shared?.state.guides.find(
    (item) => item.code === query.get("ref"),
  );
  const guide = shared
    ? source
      ? {
          referralCode: source.code,
          promoCode: source.code,
          preferredLanguage: source.language,
          status: source.status,
        }
      : null
    : await getStorefrontGuide(query.get("ref")!);
  if (!guide)
    return Response.json(
      { error: "Guide not found." },
      { status: 404, headers },
    );
  if (guide.status !== "approved")
    return Response.json(
      { error: "Guide storefront is not active." },
      { status: 403, headers },
    );
  const product = (
    shared && source ? getGuideStoreProducts(shared.state, source.id) : catalog
  ).find((item) => item.id === productId && item.status === "active");
  if (!product)
    return Response.json(
      { error: "Active product not found." },
      { status: 404, headers },
    );
  const destination = getApprovedEtsyDestination(product);
  if (destination) {
    const track =
      shared &&
      source &&
      !query.has("preview") &&
      isOutboundNavigation(request) &&
      !(await isPreviewVisitor(request));
    if (
      track &&
      !(await recordGuideTraffic(
        source.id,
        "click",
        crypto.randomUUID(),
        shared.revision,
      ))
    ) {
      if (attempt < 2) return outbound(request, productId, attempt + 1);
      return Response.json(
        { error: "The shop changed. Please try again." },
        { status: 409, headers },
      );
    }
    // A real navigation records only a click. No sale or commission mutation.
    return NextResponse.redirect(destination, {
      status: 307,
      headers: {
        ...headers,
        "X-IXITRI-Tracking": track ? "recorded" : "not-recorded",
      },
    });
  }
  const locale = parseStoreLocale(
    query.get("lang") ?? undefined,
    guide.preferredLanguage,
  );
  const m = storefrontMessages[locale];
  const back = `/r/${guide.referralCode}?lang=${locale}&product=${product.id}`;
  return new Response(
    `<!doctype html><html lang="${locale}" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>IXITRI · ${escape(m.outTitle)}</title><style>body{margin:0;background:#fbf8f1;color:#194233;font:16px/1.7 Arial,sans-serif}main{max-width:560px;margin:12vh auto;padding:28px}small{letter-spacing:3px;color:#5a705b}h1{font:38px/1.2 Georgia,serif;margin:30px 0}p{color:#657063}a{display:inline-block;background:#194233;color:white;text-decoration:none;border-radius:6px;padding:14px 20px;margin-top:24px}code{display:block;margin:20px 0;background:#edf0e5;padding:12px}</style></head><body><main><small>IXITRI / ${escape(m.storefront)}</small><h1>${escape(m.outTitle)}</h1><p>${escape(m.outText)}</p><code dir="ltr">${escape(guide.promoCode)}</code><a href="${escape(back)}">${escape(m.outBack)} →</a></main></body></html>`,
    {
      status: 503,
      headers: {
        ...headers,
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy":
          "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
      },
    },
  );
}

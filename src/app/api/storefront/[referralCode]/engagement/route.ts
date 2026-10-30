import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { sameOrigin } from "@/features/platform/admin-auth";
import { guideCookieOptions } from "@/features/guides/server-access";
import {
  sharedStorageEnabled,
  readGuideLikes,
  readGuideTraffic,
  setGuideLike,
  guideLoginAllowed,
} from "@/features/platform/server-database";
import { getSharedStorefrontAccess } from "@/features/storefront/shared-server";
import { isPreviewVisitor } from "@/features/storefront/preview-visitor";
import { speculativeTraffic } from "@/features/storefront/traffic-requests";
import {
  visitorCookie,
  createVisitor,
  readVisitor,
  visitorGuideKey,
  likeToken,
  validLikeToken,
} from "@/features/storefront/visitor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };
type Context = { params: Promise<{ referralCode: string }> };

export async function GET(request: Request, { params }: Context) {
  if (speculativeTraffic(request))
    return new Response(null, { status: 204, headers });
  if (
    !sharedStorageEnabled() ||
    (process.env.IXITRI_SESSION_SECRET?.length ?? 0) < 32
  )
    return new Response(null, { status: 503, headers });
  const workspace = await getSharedStorefrontAccess(
    (await params).referralCode,
  );
  if (!workspace) return new Response(null, { status: 404, headers });
  if (workspace.guide.status !== "approved")
    return new Response(null, { status: 403, headers });
  const excluded = await isPreviewVisitor(request);
  const saved = readVisitor((await cookies()).get(visitorCookie)?.value);
  const visitor = saved ? { id: saved, cookie: "" } : createVisitor();
  const [likes, traffic] = await Promise.all([
    readGuideLikes(
      workspace.guide.id,
      excluded ? "" : visitorGuideKey(visitor.id, workspace.guide.id),
    ),
    readGuideTraffic(workspace.guide.id),
  ]);
  const response = NextResponse.json(
    {
      ...likes,
      visits: workspace.guide.visits + traffic.visits,
      canLike: !excluded,
      token: excluded ? null : likeToken(visitor.id, workspace.guide.id),
    },
    { headers },
  );
  if (!saved && !excluded)
    response.cookies.set(
      visitorCookie,
      visitor.cookie,
      guideCookieOptions(request, 365 * 24 * 60 * 60),
    );
  return response;
}

export async function PUT(request: Request, { params }: Context) {
  if (
    !sameOrigin(request) ||
    request.headers.get("sec-fetch-site") === "cross-site" ||
    speculativeTraffic(request)
  )
    return new Response(null, { status: 403, headers });
  if (
    !sharedStorageEnabled() ||
    (process.env.IXITRI_SESSION_SECRET?.length ?? 0) < 32
  )
    return new Response(null, { status: 503, headers });
  if (await isPreviewVisitor(request))
    return new Response(null, { status: 403, headers });
  const visitor = readVisitor((await cookies()).get(visitorCookie)?.value);
  if (!visitor) return new Response(null, { status: 403, headers });
  let body: { liked: boolean; token: string };
  try {
    if (
      !request.headers.get("content-type")?.startsWith("application/json") ||
      Number(request.headers.get("content-length") ?? 0) > 300
    )
      throw new Error();
    const raw = await request.text();
    if (raw.length > 300) throw new Error();
    body = JSON.parse(raw);
    if (!body || typeof body.liked !== "boolean") throw new Error();
  } catch {
    return new Response(null, { status: 400, headers });
  }
  const code = (await params).referralCode;
  for (let attempt = 0; attempt < 3; attempt++) {
    const workspace = await getSharedStorefrontAccess(code);
    if (!workspace) return new Response(null, { status: 404, headers });
    const id = workspace.guide.id;
    if (
      workspace.guide.status !== "approved" ||
      !validLikeToken(body.token, visitor, id)
    )
      return new Response(null, { status: 403, headers });
    if (attempt === 0 && !(await guideLoginAllowed(`shop-like:${visitor}`, 60)))
      return new Response(null, {
        status: 429,
        headers: { ...headers, "Retry-After": "900" },
      });
    const key = visitorGuideKey(visitor, id);
    if (await setGuideLike(id, key, body.liked, workspace.revision))
      return Response.json(await readGuideLikes(id, key), { headers });
  }
  return new Response(null, { status: 409, headers });
}

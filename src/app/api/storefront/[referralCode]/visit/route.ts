import { sameOrigin } from "@/features/platform/admin-auth";
import {
  recordGuideTraffic,
  sharedStorageEnabled,
} from "@/features/platform/server-database";
import { getSharedStorefrontWorkspace } from "@/features/storefront/shared-server";
import { speculativeTraffic } from "@/features/storefront/traffic-requests";
import { isPreviewVisitor } from "@/features/storefront/preview-visitor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };

export async function POST(
  request: Request,
  { params }: { params: Promise<{ referralCode: string }> },
) {
  if (
    !sameOrigin(request) ||
    request.headers.get("sec-fetch-site") === "cross-site"
  )
    return new Response(null, { status: 403, headers });
  if (speculativeTraffic(request))
    return new Response(null, { status: 204, headers });
  if (!sharedStorageEnabled())
    return new Response(null, { status: 503, headers });
  if (await isPreviewVisitor())
    return new Response(null, { status: 204, headers });
  if (
    !request.headers.get("content-type")?.startsWith("application/json") ||
    Number(request.headers.get("content-length") ?? 0) > 200
  )
    return new Response(null, { status: 400, headers });
  let eventId: string;
  try {
    const raw = await request.text();
    if (raw.length > 200) throw new Error();
    const body = JSON.parse(raw);
    if (
      typeof body.eventId !== "string" ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
        body.eventId,
      )
    )
      throw new Error();
    eventId = body.eventId;
  } catch {
    return new Response(null, { status: 400, headers });
  }
  const { referralCode } = await params;
  for (let attempt = 0; attempt < 3; attempt++) {
    const workspace = await getSharedStorefrontWorkspace(referralCode);
    if (!workspace) return new Response(null, { status: 404, headers });
    if (workspace.guide.status !== "approved")
      return new Response(null, { status: 403, headers });
    if (
      await recordGuideTraffic(
        workspace.guide.id,
        "visit",
        eventId,
        workspace.revision,
      )
    )
      return new Response(null, { status: 204, headers });
  }
  return new Response(null, { status: 409, headers });
}

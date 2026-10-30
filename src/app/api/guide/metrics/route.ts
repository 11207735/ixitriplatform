import { currentGuideId } from "@/features/guides/server-access";
import { isAdminAuthenticated } from "@/features/platform/admin-auth";
import {
  readGuideAccess,
  readGuideTraffic,
  sharedStorageEnabled,
} from "@/features/platform/server-database";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  if (!sharedStorageEnabled())
    return new Response(null, { status: 503, headers });
  // Resolve ownership from the authenticated session on every request, including 304s.
  const id = await currentGuideId();
  if (!id && !(await isAdminAuthenticated()))
    return new Response(null, { status: 401, headers });
  const guide = await readGuideAccess("id", id);
  if (!guide || guide.status !== "approved")
    return new Response(null, { status: 401, headers });
  const traffic = await readGuideTraffic(guide.id);
  const metrics = {
    guideId: guide.id,
    visits: guide.visits + traffic.visits,
    clicks: guide.clicks + traffic.clicks,
  };
  const etag = `"traffic-${metrics.guideId}-${metrics.visits}-${metrics.clicks}"`;
  return request.headers.get("if-none-match") === etag
    ? new Response(null, { status: 304, headers: { ...headers, ETag: etag } })
    : Response.json(metrics, { headers: { ...headers, ETag: etag } });
}

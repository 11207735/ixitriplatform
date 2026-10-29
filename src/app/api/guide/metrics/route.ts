import { getPrivateGuideWorkspace } from "@/features/guides/shared-server";
import {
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
  const workspace = await getPrivateGuideWorkspace();
  if (!workspace) return new Response(null, { status: 401, headers });
  const traffic = await readGuideTraffic(workspace.guide.id);
  const metrics = {
    guideId: workspace.guide.id,
    visits: workspace.guide.visits + traffic.visits,
    clicks: workspace.guide.clicks + traffic.clicks,
  };
  const etag = `"traffic-${metrics.guideId}-${metrics.visits}-${metrics.clicks}"`;
  return request.headers.get("if-none-match") === etag
    ? new Response(null, { status: 304, headers: { ...headers, ETag: etag } })
    : Response.json(metrics, { headers: { ...headers, ETag: etag } });
}

import { isAdminAuthenticated } from "@/features/platform/admin-auth";
import {
  readSharedPlatformView,
  readTrafficTotals,
  sharedStorageEnabled,
} from "@/features/platform/server-database";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  const headers = { "Cache-Control": "private, no-store" };
  if (!(await isAdminAuthenticated()))
    return new Response(null, { status: 401, headers });
  if (!sharedStorageEnabled())
    return new Response(null, { status: 503, headers });
  const [{ state }, traffic] = await Promise.all([
    readSharedPlatformView(),
    readTrafficTotals(),
  ]);
  return Response.json(
    {
      visits: state.guides.reduce(
        (total, guide) => total + guide.visits,
        traffic.visits,
      ),
      clicks: state.guides.reduce(
        (total, guide) => total + guide.clicks,
        traffic.clicks,
      ),
    },
    { headers },
  );
}

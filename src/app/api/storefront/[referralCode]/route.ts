import { sharedStorageEnabled } from "@/features/platform/server-database";
import {
  getSharedStorefrontWorkspace,
  getSharedStorefrontAccess,
  sharedStorefrontSnapshot,
} from "@/features/storefront/shared-server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ referralCode: string }> },
) {
  const headers = { "Cache-Control": "no-store" };
  if (!sharedStorageEnabled())
    return Response.json(
      { error: "Shared shops are not configured." },
      { status: 503, headers },
    );
  const { referralCode } = await params;
  // Conditional polling must stay cheap even when the catalog is too large for
  // the full snapshot cache. Existence and revision are checked before any 304.
  const tag = request.headers.get("if-none-match");
  if (tag) {
    const access = await getSharedStorefrontAccess(referralCode);
    if (!access)
      return Response.json(
        { error: "Guide shop not found." },
        { status: 404, headers },
      );
    const etag = `"shop-${access.revision}"`;
    if (tag === etag)
      return new Response(null, {
        status: 304,
        headers: { ...headers, ETag: etag },
      });
  }
  const workspace = await getSharedStorefrontWorkspace(referralCode);
  if (!workspace)
    return Response.json(
      { error: "Guide shop not found." },
      { status: 404, headers },
    );
  const etag = `"shop-${workspace.revision}"`;
  if (request.headers.get("if-none-match") === etag)
    return new Response(null, {
      status: 304,
      headers: { ...headers, ETag: etag },
    });
  return Response.json(sharedStorefrontSnapshot(workspace), {
    headers: { ...headers, ETag: etag },
  });
}

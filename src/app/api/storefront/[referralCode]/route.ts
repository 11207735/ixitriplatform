import { sharedStorageEnabled } from "@/features/platform/server-database";
import { getSharedStorefront } from "@/features/storefront/shared-server";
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
  const snapshot = await getSharedStorefront((await params).referralCode);
  if (!snapshot)
    return Response.json(
      { error: "Guide shop not found." },
      { status: 404, headers },
    );
  const etag = `"shop-${snapshot.revision}"`;
  if (request.headers.get("if-none-match") === etag)
    return new Response(null, {
      status: 304,
      headers: { ...headers, ETag: etag },
    });
  return Response.json(snapshot, { headers: { ...headers, ETag: etag } });
}

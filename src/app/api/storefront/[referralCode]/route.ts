import { sharedStorageEnabled } from "@/features/platform/server-database";
import {
  getSharedStorefrontWorkspace,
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
  const workspace = await getSharedStorefrontWorkspace(
    (await params).referralCode,
  );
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

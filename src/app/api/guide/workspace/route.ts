import { getPrivateGuideSnapshot } from "@/features/guides/shared-server";
import { sharedStorageEnabled } from "@/features/platform/server-database";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  if (!sharedStorageEnabled())
    return Response.json(
      { error: "Shared guide dashboard unavailable." },
      { status: 503, headers },
    );
  const snapshot = await getPrivateGuideSnapshot();
  if (!snapshot)
    return Response.json(
      {
        error:
          "Your session ended. Sign in with your email and password at /guide/login.",
      },
      { status: 401, headers },
    );
  const etag = `"guide-${snapshot.state.selectedGuide}-${snapshot.revision}"`;
  return request.headers.get("if-none-match") === etag
    ? new Response(null, { status: 304, headers: { ...headers, ETag: etag } })
    : Response.json(snapshot, { headers: { ...headers, ETag: etag } });
}

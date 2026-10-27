import {
  isAdminAuthenticated,
  sameOrigin,
} from "@/features/platform/admin-auth";
import {
  readSharedPlatform,
  readSharedPlatformView,
  saveSharedPlatform,
  sharedStorageEnabled,
} from "@/features/platform/server-database";
import { validPlatformState } from "@/features/platform/validate-state";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };
export async function GET(request: Request) {
  if (!sharedStorageEnabled() || !(await isAdminAuthenticated()))
    return Response.json(
      { error: "Sign in to Admin." },
      { status: 401, headers },
    );
  const snapshot = await readSharedPlatformView();
  const etag = `"admin-${snapshot.revision}"`;
  const conditionalHeaders = { ...headers, ETag: etag };
  if (request.headers.get("if-none-match") === etag)
    return new Response(null, { status: 304, headers: conditionalHeaders });
  return Response.json(snapshot, { headers: conditionalHeaders });
}
export async function PUT(request: Request) {
  if (!sameOrigin(request))
    return Response.json(
      { error: "Invalid request origin." },
      { status: 403, headers },
    );
  if (!sharedStorageEnabled() || !(await isAdminAuthenticated()))
    return Response.json(
      { error: "Sign in to Admin." },
      { status: 401, headers },
    );
  if (Number(request.headers.get("content-length")) > 24_000_000)
    return Response.json(
      { error: "Images exceed the workspace size limit." },
      { status: 413, headers },
    );
  let input;
  try {
    const body = await request.text();
    if (body.length > 24_000_000)
      return Response.json(
        { error: "Images exceed the workspace size limit." },
        { status: 413, headers },
      );
    input = JSON.parse(body);
  } catch {
    return Response.json(
      { error: "Invalid workspace." },
      { status: 400, headers },
    );
  }
  if (
    !input ||
    typeof input !== "object" ||
    !Number.isSafeInteger(input.revision) ||
    !validPlatformState(input.state)
  )
    return Response.json(
      { error: "The workspace contains invalid product or shop settings." },
      { status: 400, headers },
    );
  const current = await readSharedPlatform();
  // Referral ownership is permanent, including when profiles are edited.
  if (
    current.state.guides.some((guide) =>
      input.state.guides.some(
        (next: { id: string; code: string }) =>
          (next.id === guide.id && next.code !== guide.code) ||
          (next.code === guide.code && next.id !== guide.id),
      ),
    )
  )
    return Response.json(
      { error: "Guide referral codes cannot be reassigned." },
      { status: 400, headers },
    );
  const revision = await saveSharedPlatform(input.state, input.revision);
  return revision
    ? Response.json({ revision }, { headers })
    : Response.json(
        {
          error:
            "Another administrator saved changes. Reload the workspace before saving again.",
        },
        { status: 409, headers },
      );
}

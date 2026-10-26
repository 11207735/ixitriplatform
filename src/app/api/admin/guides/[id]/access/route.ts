import {
  isAdminAuthenticated,
  sameOrigin,
} from "@/features/platform/admin-auth";
import {
  readSharedPlatform,
  sharedStorageEnabled,
} from "@/features/platform/server-database";
import { issueGuideToken } from "@/features/guides/server-access";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const headers = { "Cache-Control": "no-store" };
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
  const { id } = await params;
  if (
    !(await readSharedPlatform()).state.guides.some(
      (guide) => guide.id === id && guide.status === "approved",
    )
  )
    return Response.json(
      { error: "Select an approved guide." },
      { status: 404, headers },
    );
  return Response.json(
    { path: `/guide/access?token=${await issueGuideToken(id, "access")}` },
    { headers },
  );
}

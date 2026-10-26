import { randomBytes } from "node:crypto";
import {
  isAdminAuthenticated,
  sameOrigin,
} from "@/features/platform/admin-auth";
import {
  createGuidePasswordReset,
  readSharedPlatform,
  sharedStorageEnabled,
} from "@/features/platform/server-database";
import {
  passwordResetHash,
  passwordResetSeconds,
} from "@/features/guides/password-reset";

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
  const token = randomBytes(32).toString("hex");
  await createGuidePasswordReset(
    id,
    passwordResetHash(token),
    Date.now() + passwordResetSeconds * 1000,
  );
  return Response.json(
    {
      path: `/guide/reset-password?token=${token}`,
      expiresIn: passwordResetSeconds,
    },
    { headers },
  );
}

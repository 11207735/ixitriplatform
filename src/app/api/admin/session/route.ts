import {
  adminAuthConfigured,
  adminCookie,
  createAdminSession,
  isAdminAuthenticated,
  sameOrigin,
  sessionSeconds,
  validAdminPassword,
} from "@/features/platform/admin-auth";
import {
  loginAttemptAllowed,
  recordLoginFailure,
  sharedStorageEnabled,
} from "@/features/platform/server-database";
import { cookies } from "next/headers";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };
export async function POST(request: Request) {
  if (!sameOrigin(request))
    return Response.json(
      { error: "Invalid request origin." },
      { status: 403, headers },
    );
  if (!sharedStorageEnabled() || !adminAuthConfigured())
    return Response.json(
      {
        error: "Configure the Admin password and session secret on the server.",
      },
      { status: 503, headers },
    );
  if (!(await loginAttemptAllowed()))
    return Response.json(
      { error: "Too many attempts. Try again in 15 minutes." },
      { status: 429, headers },
    );
  let password: unknown;
  try {
    password = (await request.json()).password;
  } catch {
    /* Invalid JSON is a failed login. */
  }
  if (typeof password !== "string" || !validAdminPassword(password)) {
    await recordLoginFailure();
    return Response.json(
      { error: "Incorrect Admin password." },
      { status: 401, headers },
    );
  }
  (await cookies()).set(adminCookie, createAdminSession(), {
    httpOnly: true,
    sameSite: "strict",
    secure: new URL(request.headers.get("origin")!).protocol === "https:",
    path: "/",
    maxAge: sessionSeconds,
  });
  return Response.json({ authenticated: true }, { headers });
}
export async function DELETE(request: Request) {
  if (!sameOrigin(request) || !(await isAdminAuthenticated()))
    return Response.json(
      { error: "Sign in to Admin." },
      { status: 401, headers },
    );
  (await cookies()).delete(adminCookie);
  return Response.json({ authenticated: false }, { headers });
}

import { cookies } from "next/headers";
import { createHmac } from "node:crypto";
import {
  applicationCookie,
  applicationSessionSeconds,
  guideCookie,
  guideCookieOptions,
  issueGuideToken,
  readGuideToken,
  setupCookie,
} from "@/features/guides/server-access";
import {
  adminAuthConfigured,
  sameOrigin,
} from "@/features/platform/admin-auth";
import {
  hashGuidePassword,
  validateGuidePassword,
  verifyGuidePassword,
} from "@/features/guides/passwords";
import {
  clearGuideLoginAttempts,
  consumeGuidePasswordReset,
  createGuidePassword,
  guideLoginAllowed,
  guidePasswordHash,
  readSharedPlatformView,
  sharedStorageEnabled,
} from "@/features/platform/server-database";
import {
  passwordResetHash,
  readPasswordReset,
  resetCookie,
} from "@/features/guides/password-reset";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };
function error(message: string, status: number) {
  return Response.json({ error: message }, { status, headers });
}
export async function GET() {
  if (!sharedStorageEnabled()) return error("Shared sign-in unavailable.", 503);
  const jar = await cookies();
  const resetToken = jar.get(resetCookie)?.value;
  const resetId = resetToken ? await readPasswordReset(resetToken) : null;
  const value = jar.get(setupCookie)?.value;
  const id = value ? await readGuideToken(value, "setup") : null;
  const state = resetId || id ? (await readSharedPlatformView()).state : null;
  const resetGuide = resetId
    ? state?.guides.find(
        (item) => item.id === resetId && item.status === "approved",
      )
    : null;
  const guide = id
    ? state?.guides.find((item) => item.id === id && item.status === "approved")
    : null;
  return Response.json(
    {
      reset: resetGuide
        ? { email: resetGuide.email, name: resetGuide.name }
        : null,
      setup:
        guide && !(await guidePasswordHash(guide.id))
          ? { email: guide.email, name: guide.name }
          : null,
    },
    { headers },
  );
}
export async function POST(request: Request) {
  return signIn(request, false);
}
export async function PUT(request: Request) {
  return signIn(request, true);
}
async function signIn(request: Request, setup: boolean) {
  if (!sameOrigin(request)) return error("Invalid request origin.", 403);
  if (!sharedStorageEnabled() || !adminAuthConfigured())
    return error("Sign-in is unavailable. Contact IXITRI Support.", 503);
  try {
    const body = await request.text();
    if (body.length > 2000) return error("Sign-in details are too large.", 413);
    const input = JSON.parse(body);
    if (typeof input.email !== "string" || input.email.length > 254)
      return error("Enter your account email address.", 400);
    const email = input.email.trim().toLowerCase();
    validateGuidePassword(input.password);
    const key = createHmac("sha256", process.env.IXITRI_SESSION_SECRET!)
      .update(email)
      .digest("hex");
    if (
      !(await guideLoginAllowed("global", 200)) ||
      !(await guideLoginAllowed(key))
    )
      return Response.json(
        { error: "Too many sign-in attempts. Try again in 15 minutes." },
        { status: 429, headers: { ...headers, "Retry-After": "900" } },
      );
    let guide = (await readSharedPlatformView()).state.guides.find(
      (item) => item.email.trim().toLowerCase() === email,
    );
    let sessionPasswordHash: string | undefined;
    const jar = await cookies();
    const resetToken = jar.get(resetCookie)?.value;
    if (setup && resetToken) {
      const id = await readPasswordReset(resetToken);
      if (!guide || guide.id !== id || guide.status !== "approved")
        return error(
          "This password reset link is invalid or expired. Ask IXITRI Support for a new link.",
          403,
        );
      const hash = await hashGuidePassword(input.password);
      guide = (await readSharedPlatformView()).state.guides.find(
        (item) =>
          item.id === id &&
          item.email.trim().toLowerCase() === email &&
          item.status === "approved",
      );
      if (
        !guide ||
        !(await consumeGuidePasswordReset(
          passwordResetHash(resetToken),
          guide.id,
          hash,
        ))
      )
        return error(
          "This password reset link is invalid or expired. Ask IXITRI Support for a new link.",
          403,
        );
      sessionPasswordHash = hash;
    } else if (setup) {
      const value = jar.get(setupCookie)?.value;
      const id = value ? await readGuideToken(value, "setup") : null;
      if (!guide || guide.id !== id || guide.status !== "approved")
        return error(
          "Open the private link from IXITRI to set up your password.",
          403,
        );
      if (await guidePasswordHash(guide.id))
        return error(
          "You already have a password. Sign in to your account.",
          409,
        );
      const hash = await hashGuidePassword(input.password);
      // Recheck after asynchronous hashing in case Admin changed the account.
      guide = (await readSharedPlatformView()).state.guides.find(
        (item) =>
          item.id === id &&
          item.email.trim().toLowerCase() === email &&
          item.status === "approved",
      );
      if (!guide)
        return error("Your account changed. Contact IXITRI Support.", 403);
      if (!(await createGuidePassword(guide.id, hash)))
        return error(
          "You already have a password. Sign in to your account.",
          409,
        );
      sessionPasswordHash = hash;
    } else {
      const verifiedHash = guide ? await guidePasswordHash(guide.id) : null;
      if (!(await verifyGuidePassword(input.password, verifiedHash)) || !guide)
        return error(
          "Email or password is incorrect. If your existing account has no saved password, ask IXITRI for a private setup link.",
          401,
        );
      guide = (await readSharedPlatformView()).state.guides.find(
        (item) =>
          item.id === guide!.id && item.email.trim().toLowerCase() === email,
      );
      // A reset may finish while the password is being verified.
      if (!guide || (await guidePasswordHash(guide.id)) !== verifiedHash)
        return error("Email or password is incorrect.", 401);
      sessionPasswordHash = verifiedHash!;
      await clearGuideLoginAttempts(key);
      if (guide.status === "pending") {
        jar.delete(guideCookie);
        jar.set(
          applicationCookie,
          await issueGuideToken(guide.id, "application"),
          guideCookieOptions(request, applicationSessionSeconds),
        );
        return Response.json({ pending: true }, { headers });
      }
      if (guide.status !== "approved")
        return error(
          "Your account is not active. Contact IXITRI Support.",
          403,
        );
    }
    jar.set(
      guideCookie,
      await issueGuideToken(guide.id, "session", sessionPasswordHash),
      guideCookieOptions(request),
    );
    await clearGuideLoginAttempts(key);
    jar.delete(applicationCookie);
    jar.delete(setupCookie);
    jar.delete(resetCookie);
    return Response.json({ signedIn: true }, { headers });
  } catch (failure) {
    return error(
      failure instanceof SyntaxError
        ? "Invalid sign-in request."
        : failure instanceof Error
          ? failure.message
          : "Unable to sign in.",
      400,
    );
  }
}
export async function DELETE(request: Request) {
  if (!sameOrigin(request))
    return Response.json({ error: "Invalid request origin." }, { status: 403 });
  (await cookies()).delete(guideCookie);
  (await cookies()).delete(applicationCookie);
  (await cookies()).delete(setupCookie);
  (await cookies()).delete(resetCookie);
  return Response.json(
    { signedOut: true },
    { headers: { "Cache-Control": "no-store" } },
  );
}

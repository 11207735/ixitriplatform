import { NextResponse } from "next/server";
import {
  guideCookieOptions,
  setupCookie,
} from "@/features/guides/server-access";
import {
  passwordResetSeconds,
  readPasswordReset,
  resetCookie,
} from "@/features/guides/password-reset";
import {
  readSharedPlatform,
  sharedStorageEnabled,
} from "@/features/platform/server-database";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const id = sharedStorageEnabled() ? await readPasswordReset(token) : null;
  const valid =
    id &&
    (await readSharedPlatform()).state.guides.some(
      (guide) => guide.id === id && guide.status === "approved",
    );
  const response = new NextResponse(null, {
    status: 303,
    headers: {
      Location: valid ? "/guide/login" : "/guide/login?reason=reset",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
  if (valid) {
    response.cookies.set(
      resetCookie,
      token,
      guideCookieOptions(request, passwordResetSeconds),
    );
    response.cookies.delete(setupCookie);
  } else response.cookies.delete(resetCookie);
  return response;
}

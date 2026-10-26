import { NextResponse } from "next/server";
import { resetCookie } from "@/features/guides/password-reset";
import {
  setupCookie,
  setupSessionSeconds,
  guideCookieOptions,
  issueGuideToken,
  readGuideToken,
} from "@/features/guides/server-access";
import {
  readSharedPlatform,
  sharedStorageEnabled,
  guidePasswordHash,
} from "@/features/platform/server-database";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = sharedStorageEnabled()
    ? await readGuideToken(url.searchParams.get("token") ?? "", "access")
    : null;
  if (
    !id ||
    !(await readSharedPlatform()).state.guides.some(
      (guide) => guide.id === id && guide.status === "approved",
    )
  )
    return new Response(
      "This private link is invalid or expired. Sign in at /guide/login, or ask IXITRI for a new setup link if you have no saved password.",
      {
        status: 403,
        headers: {
          "Cache-Control": "no-store",
          "Content-Type": "text/plain; charset=utf-8",
          "Referrer-Policy": "no-referrer",
        },
      },
    );
  const response = new NextResponse(null, {
    status: 303,
    headers: { Location: "/guide/login" },
  });
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.cookies.delete(resetCookie);
  // Private links bootstrap accounts created before password sign-in. Once a password exists,
  // links cannot replace password authentication or renew the 24-hour session.
  if (!(await guidePasswordHash(id)))
    response.cookies.set(
      setupCookie,
      await issueGuideToken(id, "setup"),
      guideCookieOptions(request, setupSessionSeconds),
    );
  else response.cookies.delete(setupCookie);
  return response;
}

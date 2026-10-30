import { cookies } from "next/headers";
import {
  createApplication,
  verificationStopped,
  verificationStoppedMessage,
} from "@/features/platform/applications";
import {
  applicationCookie,
  applicationSessionSeconds,
  guideCookie,
  issueGuideToken,
  readGuideToken,
  guideCookieOptions,
  setupCookie,
  setupSessionSeconds,
} from "@/features/guides/server-access";
import {
  adminAuthConfigured,
  sameOrigin,
} from "@/features/platform/admin-auth";
import {
  readSharedPlatform,
  readSharedPlatformView,
  saveSharedPlatform,
  saveGuideApplication,
  guidePasswordHash,
  sharedStorageEnabled,
} from "@/features/platform/server-database";
import type { AdminGuide } from "@/features/admin/types";
import { hashGuidePassword } from "@/features/guides/passwords";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };
const publicProfile = (guide: AdminGuide) => ({
  id: guide.id,
  name: guide.name,
  status: guide.status,
  verificationAttempts: guide.verificationAttempts ?? 0,
});
async function applicant() {
  const token = (await cookies()).get(applicationCookie)?.value;
  const id = token ? await readGuideToken(token, "application") : null;
  return id;
}
export async function GET() {
  if (!sharedStorageEnabled())
    return Response.json(
      { error: "Shared registration unavailable." },
      { status: 503, headers },
    );
  const id = await applicant();
  if (!id)
    return Response.json(
      { error: "No pending application session." },
      { status: 401, headers },
    );
  const guide = (await readSharedPlatformView()).state.guides.find(
    (item) => item.id === id,
  );
  return guide
    ? Response.json({ guide: publicProfile(guide) }, { headers })
    : Response.json(
        { error: "No pending application session." },
        { status: 401, headers },
      );
}
export async function POST(request: Request) {
  if (!sameOrigin(request))
    return Response.json(
      { error: "Invalid request origin." },
      { status: 403, headers },
    );
  if (!sharedStorageEnabled() || !adminAuthConfigured())
    return Response.json(
      { error: "Registration is unavailable. Contact IXITRI Support." },
      { status: 503, headers },
    );
  try {
    const body = await request.text();
    if (body.length > 5000)
      return Response.json(
        { error: "Application is too large." },
        { status: 413, headers },
      );
    const input = JSON.parse(body);
    const { state, revision } = await readSharedPlatform();
    // Whitelist fields; no client-supplied status, counters or verification codes.
    const guide = createApplication(
      {
        name: input.name,
        email: input.email,
        phone: input.phone,
        city: input.city,
        area: input.area,
        language: input.language,
        payoutMethod: input.payoutMethod,
        bankAccountName: input.bankAccountName,
        rib: input.rib,
      },
      state.guides,
    );
    const passwordHash = await hashGuidePassword(input.password);
    if (
      !(await saveGuideApplication(
        {
          ...state,
          guides: [guide, ...state.guides],
          audit: [
            {
              id: crypto.randomUUID(),
              action: "Guide application",
              entity: guide.id,
              reason: "Pending administrator review",
              date: new Date().toISOString(),
            },
            ...state.audit,
          ],
        },
        revision,
        guide.id,
        passwordHash,
      ))
    )
      return Response.json(
        { error: "Please retry your application." },
        { status: 409, headers },
      );
    (await cookies()).set(
      applicationCookie,
      await issueGuideToken(guide.id, "application"),
      guideCookieOptions(request, applicationSessionSeconds),
    );
    return Response.json(
      { guide: publicProfile(guide) },
      { status: 201, headers },
    );
  } catch (error) {
    return Response.json(
      {
        error: error instanceof Error ? error.message : "Invalid application.",
      },
      { status: 400, headers },
    );
  }
}
export async function PATCH(request: Request) {
  if (!sameOrigin(request))
    return Response.json(
      { error: "Invalid request origin." },
      { status: 403, headers },
    );
  if (!sharedStorageEnabled())
    return Response.json(
      { error: "Shared registration unavailable." },
      { status: 503, headers },
    );
  const id = await applicant();
  let code: unknown;
  try {
    const body = await request.text();
    if (body.length > 100) throw new Error();
    code = JSON.parse(body).code;
  } catch {
    return Response.json(
      { error: "Invalid verification request." },
      { status: 400, headers },
    );
  }
  const { state, revision } = await readSharedPlatform();
  const guide = state.guides.find((item) => item.id === id);
  if (!guide)
    return Response.json(
      { error: "Your application session expired. Contact IXITRI Support." },
      { status: 401, headers },
    );
  // Approval alone must not let a long-lived application cookie renew guide sessions.
  if (guide.status === "approved")
    return Response.json(
      {
        error:
          "Your account is already active. Sign in with your email and password.",
      },
      { status: 403, headers },
    );
  if (guide.status !== "pending")
    return Response.json(
      { error: "Contact IXITRI Support about your application." },
      { status: 403, headers },
    );
  if (verificationStopped(guide))
    return Response.json(
      {
        guide: publicProfile(guide),
        error: verificationStoppedMessage(guide.name),
      },
      { status: 423, headers },
    );
  const correct =
    typeof code === "string" &&
    /^\d{6}$/.test(code.trim()) &&
    code.trim() === guide.verificationCode;
  const next: AdminGuide = correct
    ? {
        ...guide,
        status: "approved",
        verificationCode: undefined,
        verifiedAt: new Date().toISOString(),
      }
    : {
        ...guide,
        verificationAttempts: (guide.verificationAttempts ?? 0) + 1,
      };
  if (
    !(await saveSharedPlatform(
      {
        ...state,
        guides: state.guides.map((item) => (item.id === id ? next : item)),
      },
      revision,
    ))
  )
    return Response.json(
      { error: "Your application changed. Try again." },
      { status: 409, headers },
    );
  if (!correct)
    return Response.json(
      {
        guide: publicProfile(next),
        error: verificationStopped(next)
          ? verificationStoppedMessage(next.name)
          : "The verification code does not match. Check the code from IXITRI Support.",
      },
      { status: verificationStopped(next) ? 423 : 400, headers },
    );
  (await cookies()).delete(applicationCookie);
  if (!(await guidePasswordHash(guide.id))) {
    (await cookies()).set(
      setupCookie,
      await issueGuideToken(guide.id, "setup"),
      guideCookieOptions(request, setupSessionSeconds),
    );
    return Response.json({ verified: true, needsPassword: true }, { headers });
  }
  (await cookies()).set(
    guideCookie,
    await issueGuideToken(guide.id, "session"),
    guideCookieOptions(request),
  );
  return Response.json({ verified: true }, { headers });
}

import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { guidePasswordHash } from "@/features/platform/server-database";
export const guideCookie = "ixitri-guide-session";
export const applicationCookie = "ixitri-guide-application";
export const setupCookie = "ixitri-guide-password-setup";
export const guideSessionSeconds = 24 * 60 * 60;
export const applicationSessionSeconds = 30 * 24 * 60 * 60;
export const setupSessionSeconds = 15 * 60;
type GuideTokenPurpose = "access" | "session" | "application" | "setup";
function sign(payload: string) {
  return createHmac("sha256", process.env.IXITRI_SESSION_SECRET!)
    .update(`guide:${payload}`)
    .digest("hex");
}
async function credentialVersion(guideId: string, verifiedHash?: string) {
  return createHmac("sha256", process.env.IXITRI_SESSION_SECRET!)
    .update(
      `guide-password:${verifiedHash ?? (await guidePasswordHash(guideId)) ?? ""}`,
    )
    .digest("hex");
}
export async function issueGuideToken(
  guideId: string,
  purpose: GuideTokenPurpose,
  verifiedHash?: string,
) {
  const seconds =
    purpose === "access"
      ? 7 * 24 * 60 * 60
      : purpose === "application"
        ? applicationSessionSeconds
        : purpose === "setup"
          ? setupSessionSeconds
          : guideSessionSeconds;
  const issuedAt = Date.now();
  const payload = Buffer.from(
    JSON.stringify({
      guideId,
      purpose,
      issuedAt,
      expires: issuedAt + seconds * 1000,
      nonce: randomBytes(16).toString("hex"),
      ...(purpose === "session"
        ? { credentialVersion: await credentialVersion(guideId, verifiedHash) }
        : {}),
    }),
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}
export async function readGuideToken(
  token: string,
  purpose: GuideTokenPurpose,
) {
  if (!process.env.IXITRI_SESSION_SECRET || token.length > 1000) return null;
  const [payload, signature, extra] = token.split(".");
  if (extra || !payload || !/^[a-f0-9]{64}$/.test(signature ?? "")) return null;
  if (
    !timingSafeEqual(
      Buffer.from(signature, "hex"),
      Buffer.from(sign(payload), "hex"),
    )
  )
    return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString());
    return typeof decoded.guideId === "string" &&
      decoded.purpose === purpose &&
      (purpose !== "session" ||
        (Number.isSafeInteger(decoded.issuedAt) &&
          decoded.issuedAt <= Date.now() &&
          decoded.expires <= decoded.issuedAt + guideSessionSeconds * 1000 &&
          decoded.credentialVersion ===
            (await credentialVersion(decoded.guideId)))) &&
      Number.isSafeInteger(decoded.expires) &&
      decoded.expires > Date.now()
      ? (decoded.guideId as string)
      : null;
  } catch {
    return null;
  }
}
export async function currentGuideId() {
  const value = (await cookies()).get(guideCookie)?.value;
  return value ? await readGuideToken(value, "session") : null;
}
export function guideCookieOptions(
  request: Request,
  maxAge = guideSessionSeconds,
) {
  return {
    httpOnly: true,
    secure:
      request.headers.get("x-forwarded-proto") === "https" ||
      new URL(request.url).protocol === "https:",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

import "server-only";
import {
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { cookies } from "next/headers";

export const adminCookie = "ixitri-admin-session";
export const sessionSeconds = 8 * 60 * 60;
function secret() {
  return process.env.IXITRI_SESSION_SECRET || "";
}
export function adminAuthConfigured() {
  return (
    (process.env.IXITRI_ADMIN_PASSWORD?.length ?? 0) >= 16 &&
    secret().length >= 32
  );
}
function adminPasswordDigest(value: string) {
  return createHmac("sha256", secret())
    .update("ixitri-admin-password-v1:")
    .update(value)
    .digest();
}
export function validAdminPassword(password: string) {
  if (!adminAuthConfigured() || password.length > 1024) return false;
  return timingSafeEqual(
    adminPasswordDigest(password),
    adminPasswordDigest(process.env.IXITRI_ADMIN_PASSWORD!),
  );
}
export function createAdminSession() {
  const payload = `${Date.now() + sessionSeconds * 1000}.${randomBytes(24).toString("hex")}`;
  return `${payload}.${createHmac("sha256", secret()).update(payload).digest("hex")}`;
}
export async function isAdminAuthenticated() {
  if (!adminAuthConfigured()) return false;
  const token = (await cookies()).get(adminCookie)?.value;
  if (!token) return false;
  const [expiry, nonce, signature, extra] = token.split(".");
  if (
    extra ||
    !/^\d+$/.test(expiry) ||
    !/^[a-f0-9]{48}$/.test(nonce ?? "") ||
    !/^[a-f0-9]{64}$/.test(signature ?? "") ||
    Number(expiry) <= Date.now()
  )
    return false;
  const expected = createHmac("sha256", secret())
    .update(`${expiry}.${nonce}`)
    .digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    const source = new URL(origin);
    // Next may use an internal hostname in request.url behind its Node server.
    return (
      origin === source.origin &&
      ["http:", "https:"].includes(source.protocol) &&
      source.host === request.headers.get("host")
    );
  } catch {
    return false;
  }
}

import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const visitorCookie = "ixitri-shop-visitor";
const signature = (value: string) =>
  createHmac("sha256", process.env.IXITRI_SESSION_SECRET!)
    .update(`shop:${value}`)
    .digest("hex");
function equal(a: string, b: string) {
  return (
    /^[a-f0-9]{64}$/.test(a) &&
    timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"))
  );
}
export function readVisitor(value?: string) {
  if (!value || value.length > 200) return null;
  const [id, sig, extra] = value.split(".");
  return !extra && /^[a-f0-9]{48}$/.test(id) && equal(sig ?? "", signature(id))
    ? id
    : null;
}
export function createVisitor() {
  const id = randomBytes(24).toString("hex");
  return { id, cookie: `${id}.${signature(id)}` };
}
export const visitorGuideKey = (id: string, guideId: string) =>
  signature(`${id}:${guideId}`);
export function likeToken(id: string, guideId: string) {
  const expires = Date.now() + 3_600_000;
  return `${expires}.${signature(`${id}:${guideId}:${expires}`)}`;
}
export function validLikeToken(value: unknown, id: string, guideId: string) {
  if (typeof value !== "string" || value.length > 100) return false;
  const [expires, sig, extra] = value.split(".");
  return (
    !extra &&
    /^\d+$/.test(expires) &&
    Number(expires) > Date.now() &&
    Number(expires) <= Date.now() + 3_600_000 &&
    equal(sig ?? "", signature(`${id}:${guideId}:${expires}`))
  );
}

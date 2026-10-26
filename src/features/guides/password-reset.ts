import "server-only";
import { createHash } from "node:crypto";
import { guidePasswordResetId } from "@/features/platform/server-database";

export const resetCookie = "ixitri-guide-password-reset";
export const passwordResetSeconds = 15 * 60;
export function passwordResetHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
export async function readPasswordReset(token: string) {
  return /^[a-f0-9]{64}$/.test(token)
    ? await guidePasswordResetId(passwordResetHash(token))
    : null;
}

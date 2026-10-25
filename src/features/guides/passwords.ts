import "server-only";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

export function validateGuidePassword(
  password: unknown,
): asserts password is string {
  if (
    typeof password !== "string" ||
    password.length < 10 ||
    password.length > 128
  )
    throw new Error("Use a password between 10 and 128 characters.");
}
function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(
      password,
      salt,
      64,
      { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
      (error, key) => {
        if (error) reject(error);
        else resolve(key);
      },
    );
  });
}
export async function hashGuidePassword(password: unknown) {
  validateGuidePassword(password);
  const salt = randomBytes(16).toString("hex");
  return `scrypt-v1:${salt}:${(await derive(password, salt)).toString("hex")}`;
}
export async function verifyGuidePassword(
  password: string,
  stored: string | null,
) {
  const [version, salt, digest] = (stored ?? "").split(":");
  const valid =
    version === "scrypt-v1" &&
    /^[a-f0-9]{32}$/.test(salt ?? "") &&
    /^[a-f0-9]{128}$/.test(digest ?? "");
  // Do the same expensive work for unknown accounts and accounts without a password.
  const actual = await derive(password, valid ? salt : "0".repeat(32));
  return (
    timingSafeEqual(
      actual,
      Buffer.from(valid ? digest : "0".repeat(128), "hex"),
    ) && valid
  );
}

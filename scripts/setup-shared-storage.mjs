import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
const target = new URL("../.env.local", import.meta.url);
let contents = "";
try {
  contents = await readFile(target, "utf8");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const defaults = {
  IXITRI_SHARED_STORAGE: "sqlite",
  IXITRI_DATABASE_PATH: "data/platform.sqlite",
  IXITRI_ADMIN_PASSWORD: randomBytes(24).toString("base64url"),
  IXITRI_SESSION_SECRET: randomBytes(48).toString("hex"),
};
for (const [key, value] of Object.entries(defaults))
  if (!new RegExp(`^${key}=`, "m").test(contents))
    contents += `\n${key}=${value}\n`;
await writeFile(target, contents, { mode: 0o600 });
console.log(
  "Shared storage configured in .env.local. Use its IXITRI_ADMIN_PASSWORD to sign in at /admin. Restart the server to apply the settings.",
);

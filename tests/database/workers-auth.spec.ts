import { test, expect } from "@playwright/test";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { release } from "node:os";
import { scryptSync, createHmac } from "node:crypto";

test("Workers preserves existing scrypt password digests and server secret access", async () => {
  test.skip(
    process.platform === "darwin" && Number(release().split(".")[0]) < 22,
    "workerd requires macOS >=13.5; runs on Linux CI",
  );
  const secret = "isolated-test-session-secret-0123456789";
  const runtime = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      compatibilityDate: "2026-10-25",
      compatibilityFlags: ["nodejs_compat"],
      bindings: { IXITRI_SESSION_SECRET: secret },
      script: `
      import { env } from 'cloudflare:workers';
      import { scrypt, createHmac } from 'node:crypto';
      export default { async fetch() {
        const key = await new Promise((resolve, reject) => scrypt('existing-password', 'existing-salt', 64,
          { N:32768, r:8, p:1, maxmem:64*1024*1024 }, (error, key) => error ? reject(error) : resolve(key)));
        return Response.json({ digest:key.toString('hex'),
          hmac:createHmac('sha256', env.IXITRI_SESSION_SECRET).update('session').digest('hex'),
          processEnvMatches:process.env.IXITRI_SESSION_SECRET === env.IXITRI_SESSION_SECRET,
          userAgent:navigator.userAgent });
      } };
    `,
    }),
  );
  try {
    const result = (await (
      await runtime.dispatchFetch("http://test.local")
    ).json()) as Record<string, unknown>;
    expect(result.digest).toBe(
      scryptSync("existing-password", "existing-salt", 64, {
        N: 32768,
        r: 8,
        p: 1,
        maxmem: 64 * 1024 * 1024,
      }).toString("hex"),
    );
    expect(result.hmac).toBe(
      createHmac("sha256", secret).update("session").digest("hex"),
    );
    expect(result.processEnvMatches).toBe(true);
    expect(result.userAgent).toBe("Cloudflare-Workers");
  } finally {
    await runtime.dispose();
  }
});

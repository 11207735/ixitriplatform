// Local fixtures only. CPU here is Node process CPU, NOT Cloudflare billed CPU.
// Run after a fresh Next webpack build: node scripts/profile-worker-routes.mjs
import { spawn } from "node:child_process";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { createHmac, randomBytes } from "node:crypto";
import { createJiti } from "jiti";
import { setTimeout as delay } from "node:timers/promises";

const jiti = createJiti(import.meta.url, { alias: { "@": resolve("src") } });
const { initialPlatformState } = await jiti.import(
  "../tests/fixtures/platform.ts",
);
const { cleanSharedPlatform } = await jiti.import(
  "../src/features/platform/shared-platform-reader.ts",
);
const { openSqliteDatabase } = await jiti.import(
  "../src/features/platform/sqlite-database.ts",
);
const folder = await mkdtemp(join(tmpdir(), "ixitri-route-profile-"));
const databasePath = join(folder, "fixture.sqlite");
const state = cleanSharedPlatform(structuredClone(initialPlatformState));
state.products[0].image.src = "data:image/jpeg;base64," + "A".repeat(2_100_000);
const database = openSqliteDatabase(databasePath, JSON.stringify(state));
await database
  .prepare("INSERT INTO guide_credentials(guide_id,password_hash) VALUES(?,?)")
  .bind("IX-G001", "profile-fixture-hash")
  .run();
const secret = "isolated-route-profile-secret-01234567890123456789";
const sign = (value) =>
  createHmac("sha256", secret).update(value).digest("hex");
const issuedAt = Date.now();
const payload = Buffer.from(
  JSON.stringify({
    guideId: "IX-G001",
    purpose: "session",
    issuedAt,
    expires: issuedAt + 86_400_000,
    nonce: randomBytes(16).toString("hex"),
    credentialVersion: sign("guide-password:profile-fixture-hash"),
  }),
).toString("base64url");
const cookie = `ixitri-guide-session=${payload}.${sign(`guide:${payload}`)}`;
const measurements = [];
const port = 3197;
for (const path of [
  "/guide",
  "/guide/login",
  "/guide/register",
  "/r/GUIDE_ABDE",
]) {
  // Restart for each route/representation to include first-request module work.
  for (const rsc of [false, true]) {
    const samples = [];
    const child = spawn(
      process.execPath,
      [
        "--import",
        resolve("scripts/profile-http-preload.mjs"),
        "node_modules/next/dist/bin/next",
        "start",
        "--hostname",
        "127.0.0.1",
        "--port",
        String(port),
      ],
      {
        env: {
          ...process.env,
          IXITRI_SHARED_STORAGE: "sqlite",
          IXITRI_DATABASE_PATH: databasePath,
          IXITRI_SESSION_SECRET: secret,
          IXITRI_ADMIN_PASSWORD: "isolated-profile-admin-password",
        },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    let ready = false;
    let pending = "";
    child.stdout.on("data", (chunk) => {
      pending += chunk.toString();
      if (pending.includes("Ready in")) ready = true;
      const lines = pending.split("\n");
      pending = lines.pop();
      for (const line of lines)
        if (line.startsWith("IXITRI_PROFILE "))
          samples.push(JSON.parse(line.slice("IXITRI_PROFILE ".length)));
    });
    child.stderr.on("data", (chunk) => process.stderr.write(chunk));
    try {
      for (let i = 0; !ready && i < 300 && child.exitCode === null; i++)
        await delay(100);
      if (!ready) throw new Error("Profile server did not start");
      for (let sample = 0; sample < 6; sample++) {
        const response = await fetch(
          `http://127.0.0.1:${port}${path}${rsc ? "?_rsc=" : ""}`,
          {
            headers: { Cookie: cookie, ...(rsc ? { RSC: "1" } : {}) },
            redirect: "manual",
          },
        );
        if (response.status !== 200)
          throw new Error(`Unexpected profile status ${response.status}`);
        const bytes = (await response.arrayBuffer()).byteLength;
        for (let i = 0; samples.length <= sample && i < 100; i++)
          await delay(10);
        if (!samples[sample]) throw new Error("Missing CPU measurement");
        measurements.push({
          ...samples[sample],
          phase: sample === 0 ? "cold" : "warm",
          bytes,
        });
        await delay(50);
      }
    } finally {
      if (child.exitCode === null) {
        const exited = new Promise((done) => child.once("exit", done));
        child.kill("SIGTERM");
        await exited;
      }
    }
  }
}
// Playwright clears test-results at startup; keep profiles in their own temp directory.
const output = process.argv[2] || join(folder, "route-profile.json");
await writeFile(
  output,
  JSON.stringify(
    {
      runtime: process.version,
      engine: "Node/Next webpack; no D1 network waiting; NOT Worker CPU",
      fixtureImageCharacters: 2_100_000,
      measurements,
    },
    null,
    2,
  ),
);
for (const path of new Set(measurements.map((m) => m.path)))
  for (const rsc of [false, true]) {
    const group = measurements.filter((m) => m.path === path && m.rsc === rsc);
    console.log(
      JSON.stringify({
        path,
        rsc,
        cold: group[0],
        warmMeanCpuMs:
          group.slice(1).reduce((n, m) => n + m.processCpuMs, 0) / 5,
        warmMeanWallMs: group.slice(1).reduce((n, m) => n + m.wallMs, 0) / 5,
      }),
    );
  }
console.log(`Profile saved to ${output}`);

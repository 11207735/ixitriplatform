import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/database",
  workers: 1,
  fullyParallel: false,
  timeout: 30_000,
  use: { trace: "off" },
});

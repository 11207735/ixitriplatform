import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/shared",
  workers: 1,
  fullyParallel: false,
  timeout: 45000,
  use: {
    ...(process.env.PLAYWRIGHT_USE_SYSTEM_CHROME === "1"
      ? { channel: "chrome" }
      : {}),
    baseURL: "http://127.0.0.1:3101",
    viewport: { width: 1440, height: 1000 },
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm start -- --hostname 127.0.0.1 --port 3101",
    url: "http://127.0.0.1:3101",
    reuseExistingServer: false,
    timeout: 30000,
    env: {
      IXITRI_SHARED_STORAGE: "sqlite",
      IXITRI_DATABASE_PATH: `test-results/shared-${process.pid}.sqlite`,
      IXITRI_ADMIN_PASSWORD: "ixitri-test-admin-password-only",
      IXITRI_SESSION_SECRET: "ixitri-test-session-secret-01234567890123456789",
    },
  },
});

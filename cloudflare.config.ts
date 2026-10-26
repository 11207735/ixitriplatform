import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "ixitri",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-10-25",
    compatibilityFlags: ["nodejs_compat"],

    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },

    env: {
      ASSETS: bindings.assets(),
      IXITRI_SHARED_STORAGE: bindings.text("d1"),
      IXITRI_ADMIN_PASSWORD: bindings.secret(),
      IXITRI_SESSION_SECRET: bindings.secret(),

      // IXITRI Cloudflare D1 database
      DB: bindings.d1({
        name: "ixitri-platform-test",
        dev: { remote: false },
      }),
    },
  }),
});

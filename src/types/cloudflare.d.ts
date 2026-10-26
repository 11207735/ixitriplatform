// Minimal ambient declaration keeps the standard Node/Next.js typecheck independent
// of Cloudflare's global DOM types. Runtime bindings come only from Workers.
declare module "cloudflare:workers" {
  export const env: { DB?: unknown };
}

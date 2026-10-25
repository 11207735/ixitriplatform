# Shared Admin and guide shops

The [guide account verification update](guide-account-verification.md) adds shared applications, account holder name and RIB validation, verification lockout and Admin resets, weekly dashboard defaults, pinned messages and 30-day message retention.

The [sale confirmation and private guide dashboard update](manual-sale-confirmations.md) adds Admin-confirmed sales, personal guide sessions, cross-device guide messages and optional message links. Its guide access workflow supersedes the earlier browser-only portal limitation described below.

Guide shops support a persistent server workspace, separate from the earlier browser-only preview. The local `.env.local` is configured by `npm run setup:shared`; its generated `IXITRI_ADMIN_PASSWORD` signs in at `/admin`. Keep that file private. Restart the server after changing environment values.

## Shared shop configuration

Admin → Guide Shops now edits one shared shop without choosing a guide. Products, design, visibility and collections apply to every existing and future guide. Existing shop configuration is consolidated once; personal promo codes, financial records, messages and approval remain guide-specific. See [shared shop editing](admin-shop-editor.md).

Each public guide shop shows the guide’s first name by default. Under Edit Profile → Shop name & profile photo, approved guides can save a custom shop name and upload, replace or remove their own photo without Admin permission. Clearing the shop name restores the first-name default. Personal photos take priority over the shared default photo and appear in the guide’s profile menu and public shop. The shared display name is used only in the Admin preview. Account and payout edits still require the existing one-use Admin permission.

## Current behavior

Authenticated Admin edits are queued to `/api/admin/platform` and committed to SQLite. The save banner reports pending, saved, and failed writes. Reload and Retry are available on failures; a stale revision is rejected instead of overwriting another administrator’s changes. An existing browser workspace is imported on the first authenticated sign-in only when the database is still at its initial revision. Other browsers load the server workspace.

Public `/r/[referralCode]` and `/preview/shops/[id]` routes resolve each guide’s identity and the shared active products on the server. Open shops check for updates every two seconds and when returning to the tab or going online. Responses use a revision ETag so unchanged shops do not redownload uploaded artwork. A new browser starts with the server’s latest saved data.

The synchronized fields include product title, description, price/reduction, type, artwork/crop/gallery, video, categories, translations, activity/deletion, shop assignments/exclusions, main product, selected products, personal shop name/photo, shared default photo/bio, product-page background, store branding, support email, guide preferred language, approval status, and collections in the product catalog. Product galleries resolve the selected product from the current catalog, so an open gallery also updates. Clearing or deleting a product removes its purchase control. Native dialogs fill phone screens, scroll internally, keep a sticky close control, and restore the shop’s scrolling when closed. Video keeps its 9:16 aspect ratio.

Global storefront branding and support email are editable under Admin → Platform Edit; the shared store name applies to all guides. Product translations are saved under Admin → Languages and appear for the corresponding shop language. Legacy guide-specific products are retained in the central shared catalog. Collections appear in the View All filter; only active collections with visible products are exposed.

Public responses explicitly project storefront fields. They do not include guide emails, phones, payout details, commissions, balances, verification codes, Admin messages, transfers or audit records. These APIs publish storefront configuration; financial data remains illustrative and Etsy listing approval/coupon verification retains its existing server controls. Guide registration now uses shared applications and WhatsApp code verification. Approved guides use private signed guide sessions; guides sign in with their email and password and reauthenticate every 24 hours. Existing guides without a saved password set one using a private Admin link; see [guide account verification](guide-account-verification.md).

## Deploying

The implementation currently targets **one persistent Node.js server** (Node 22.13+), with all devices using that same server URL. Configure these private server environment variables:

```dotenv
IXITRI_SHARED_STORAGE=sqlite
IXITRI_DATABASE_PATH=/persistent-volume/ixitri/platform.sqlite
IXITRI_ADMIN_PASSWORD=<a long unique password, minimum 16 characters>
IXITRI_SESSION_SECRET=<at least 32 random characters>
```

Build with `npm run build -- --webpack`, then run `npm start`. Put the server behind HTTPS and preserve the original Host header through the proxy. The proxy’s request body limit must allow product artwork uploads (the application permits a 24 MB workspace). Keep the database directory on a durable private volume and back it up consistently, including SQLite’s write-ahead log or using a SQLite backup operation. Keep the session secret stable across restarts; rotate both credentials to invalidate existing sessions.

Do not deploy this SQLite configuration to Vercel, an ephemeral filesystem, or multiple independent replicas. Those environments require a shared managed database adapter first. The SQLite backend rejects Vercel explicitly. No hosting account, public deployment, or external database has been created by this change.

To retain the original isolated fixture preview, set `IXITRI_SHARED_STORAGE=off` and restart. The standard Playwright suite does this automatically. `npm run test:shared` starts a separate SQLite-backed server and tests authenticated writes, rejected stale writes, independent browser sessions, live open-product updates, uploads/references, translations, status changes, collections and public data minimization.

Admin sessions last eight hours, use an HTTP-only SameSite cookie, and are signed with the server secret. Mutations require an Admin session and a matching request Origin/Host; repeated failed password attempts are throttled in the persistent database. The secret and password are never sent to public clients.

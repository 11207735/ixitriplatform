# Phase 01 architecture

The App Router renders public presentation and an isolated interactive admin fixture workspace. Domain contracts express future boundaries without implementing persistence or pretending that TypeScript types enforce database integrity. Feature modules own product and referral behavior; shared UI owns reusable presentation. Later server services must separate identity/authorization, product catalog, permanent code registry, referral events, Etsy evidence reconciliation, ledger/settlement and payouts.

## Guide codes and coupon lifecycle

Canonical public identifiers use `GUIDE_` followed by 3–24 ASCII uppercase letters/digits. Normalize by trimming and uppercasing, then validate. An approved guide has one current public code used both for its referral URL and Etsy coupon identifier. This identifier is stable and is never allocated to another guide.

Future database requirements: globally unique normalized code registry; immutable guide ownership; at most one current registration per guide; no hard deletion/reuse of retired codes. The registry must include assignment and retirement history. An administrator code change records actor, reason, old/new registrations and approval evidence atomically; it never rewrites earlier visits, clicks, orders or ledger entries. Historical code lookup resolves the original guide. Redirect/retirement behavior for old QR links must be explicitly configured.

Coupon creation takes place separately in a supported Etsy workflow. IXITRI records verification evidence, shop, listing applicability and expiry. An unverified/expired/inactive coupon gets no active-coupon or discount claim. Verify supported identifier constraints before allocating production codes; the Phase 01 example does not assert Etsy acceptance.

## Referral journey

QR → localized referral page → copy guide code → outbound Etsy action → checkout on Etsy → authentic order evidence → admin reconciliation. Visits/clicks measure traffic only; they never verify purchases. Future click recording occurs server-side before a validated redirect to the configured Etsy listing. Use an allowlisted HTTPS Etsy destination, registered product/code IDs and minimized retention of visitor information; never accept arbitrary redirect URLs. Persist click IDs separately from order attribution. Missing codes or unverifiable evidence never fall back to invented click-based commissions.

## Financial contracts

Amounts are integer minor units with explicit ISO currency. The display formatter uses currency-specific decimal exponents; future financial ingress must validate the supported currency list. No floating-point ledger money or cross-currency addition. Reject negative order amounts, unsafe integers, unsupported currency, malformed IDs, impossible quantities/dates and out-of-range values at future server ingress.

A product commission policy is administrator-configured, versioned, currency-specific and fixed per Etsy line in the initial proposed contract (for example USD 300 or 500 minor units). Snapshot the policy at reconciliation; quantity does not multiply commission under this policy. Per-unit or percent policies require a separate explicit specification. Reject currency mismatch rather than silently converting.

Every ledger entry is immutable and signed. Future implementation must constrain entry kinds and signs: earned creates a positive pending amount; settlement atomically transfers negative pending and positive available amounts; payout reservation atomically transfers available to reserved; payment atomically transfers reserved to paid; rejected payouts transfer reserved back to available. Transfer pairs share a group ID. Reversals reference original entries and are append-only, idempotent adjustments in the affected bucket. Never edit amounts to hide corrections.

Wallets are trusted server projections per currency: pending, available, requested/reserved, paid out, gross lifetime earned and positive magnitude of reversed commissions. Lifetime earned counts initial earned entries only; settlement transfers do not create new earnings. Available earnings require elapsed configured settlement and an affirmative refund/cancellation/dispute review. A disputed or refunded order is ineligible for withdrawal. If reversal exceeds remaining funds, freeze further payout and record a recovery obligation; do not erase a paid-out history or clamp away debt.

## Future database invariants (no SQL in Phase 01)

- Unique Etsy import by `(shop_id, order_id)` and line by `(shop_id, order_id, line_item_id)`.
- Single guide attribution at order level; lines inherit it and cannot credit other guides.
- Unique initial earned commission by `(shop_id, order_id, line_item_id)` plus unique event idempotency keys for adjustments/transfers.
- Referential consistency between evidence, shop/order, line, registration owner and ledger guide. Require verified evidence before approval.
- Atomic reconciliation + ledger insert; lock order/line state to avoid race-condition duplicates.
- Atomic payout reservation and balance check; unique request idempotency key scoped to guide; reject concurrent reservations beyond available balance.
- Audit rows are append-only and include actor, reason, timestamps and before/after state. Financial adjustments link to evidence and original entries.

## Security and scope

Future administrator actions require authenticated server-side role authorization on every endpoint/service. UI hiding is insufficient. Guide wallet access is scoped to the authenticated guide, tourists receive only public guide/product/code information, and evidence/private financial data stays in protected server storage. Store no private Etsy credential in `NEXT_PUBLIC_` or client bundles. Order IDs are strings to preserve numeric precision; validate against the chosen supported evidence/API format before ingestion. Evidence uploads need size/type checks, hashing, access controls and retention rules. No operational admin endpoints or credential fields exist in Phase 01. Admin UI forms modify demo state only; UI controls never confer authorization.

## Admin UI architecture

`src/app/(public)` preserves the navy public site URLs and server-rendered presentation. `src/app/admin/layout.tsx` owns the client demo provider and scoped forest-green workspace. Modular navigation supplies the shell, search and a server allowlist for `/admin/[section]`; all configured links have a matching view and unknown sections return 404. The root layout holds metadata and global Tailwind styles, while each route group owns its visual shell.

`src/features/admin/components` contains the sidebar, header, range selector, stats, responsive SVG analytics chart, performance panel, paginated table, dialogs and validated product/order forms. `views` holds bounded product, guide, coupon, reconciliation, financial, analytics and system views. Native dialogs supply browser focus trapping/restoration and Escape handling; mobile navigation uses the same menu configuration. The chart supports pointer tooltips and a keyboard day-inspection slider without an additional chart dependency.

The client provider retains product/guide edits and synthetic action notes during admin navigation. Financial snapshots are read-only fixtures. They never derive from local editable data and no client arithmetic changes wallet balances. Local reconciliation drafts stay awaiting evidence; no typed field can set an order verified. Coupon notes never set coupon status to verified. CSV output is restricted to generated sample daily metrics. Future backend integration should replace feature service boundaries with authorized server reads/writes, not make the browser provider a source of financial truth.

Product forms require canonical HTTPS Etsy listing destinations, matching optional numeric listing IDs, unique local internal IDs, bounded titles/descriptions, integer minor-unit amounts, supported currencies, valid promotional display prices and language selection. These checks improve preview quality; the future server must repeat them and enforce permanent code ownership, authenticated evidence review, transaction locking and database idempotency. Product deletion in the demo removes a presentation fixture only; production deletion must archive catalog records referenced by orders or ledger history.

Before production, implement protected evidence uploads, guide/admin identity and role checks, durable product localization, audited policy versioning, the permanent registry, unique shop/order/line constraints and authoritative ledger services described above. Account and payout destination changes must require server authorization. The public demo is not suitable for handling private operational records.

## Phase 03 partner presentation

The independent guide `(portal)` and `(auth)` layouts and `/partners` page extend the frontend without adding persistence. Admin and guide catalogs now share canonical product definitions; existing admin session mutations remain isolated. Guide contracts, QR generation, preview security and planned authenticated onboarding are documented in [Guide Partner Portal](guide-partner-portal.md).

## Personal storefront extension

The `(storefront)` group now owns `/r/[referralCode]` with a boutique shell and a server-only public projection of the central digital/physical catalog. The guide workspace adds My Store links and `/guide/store`. Outbound purchase routing validates guide eligibility, active products and independently approved exact Etsy destinations; absent genuine configuration fails closed. Coupon display requires authentic verified applicability rather than a promotional reference price. No tracking or accounting persistence is introduced. See [storefront architecture, changed files and future integration](guide-storefront.md).

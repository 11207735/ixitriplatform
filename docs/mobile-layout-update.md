# Mobile layout update

The shared mobile styles in `src/app/mobile.css` cover the marketplace, partner registration, Guide portal, Admin dashboard and referral storefronts. They apply through 850 pixels, including tablet portrait and common phone landscape widths; desktop styles retain their existing layouts.

## Changes

- Form inputs, selects and textareas use 16-pixel text. Primary controls and icon buttons have at least 44-pixel touch targets.
- Headers wrap naturally. Admin approval notifications stay available on phones. The Guide drawer also works on wider phones and tablets.
- Collection rows remain swipeable with wider product cards. Marketplace captions and prices are readable; the narrowest phones use a single discovery column.
- Admin records and Guide commission history become labeled cards with every field available. Explicit table/row/cell roles preserve table semantics; desktop tables retain their columns.
- Forms, recipient checkboxes, action groups and profile content wrap within their containers. QR previews and device uploads scale within the available width.
- Dialogs have scrollable content and fit the dynamic viewport in portrait and landscape. Export uses an accessible icon on compact headers.
- Referral storefront controls, product copy, language tabs, footer links and error-page headings use appropriate mobile sizing, including the Arabic storefront.

## Validation

`tests/mobile.spec.ts` checks 48 routes at 320, 390, 430 and 768 pixels, including error pages, selected referral products and the unavailable Etsy destination page. It verifies no horizontal page overflow or enabled text controls below 16 pixels. It also exercises public/Admin/Guide navigation and the Add Product dialog at 320 × 740, 667 × 375 and 844 × 390. Phone screenshots cover the homepage, profile, platform editor, guide records, wallet and referral storefront. Tests use touch-enabled mobile browser emulation; screenshot review complements the DOM checks.

Production webpack build, TypeScript compilation, ESLint and formatting checks passed. The full regression suite passed all 31 browser tests, including the 192 route/width combinations in the new mobile audit.

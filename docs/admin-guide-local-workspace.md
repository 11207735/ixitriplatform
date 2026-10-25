# Admin and Guide local workspace

The current [guide account, bank detail and message behavior](guide-account-verification.md) supersedes the original registration and messaging limits below. Shared storage supports applications across devices; local mode remains available for sample data.

The requested tools work as a **persistent local demo**, as selected by the user. Open `/admin`; no admin credentials are configured. There is no external API integration or new API settings panel. Production authentication, cross-device delivery, online presence and catalog publishing require a backend.

## Working controls

- `/admin/products`: Physical Item and Digital Download remain available. Upload a PNG/JPEG/WebP from the device, preview it, save, edit and delete. Images are resized to at most 1,200 pixels and stored as JPEG data in this browser. The Guide catalog reads the saved local catalog; public product routes retain the canonical fixtures.
- `/guide/register`: saves sample name, email, phone, city, language and payout-method preference as a pending application. Passwords and payout identifiers are not stored. Duplicate application emails are rejected locally.
- Admin notification bell: shows the actual pending count, applicant names and links to application details. Review contact/location details, then set approval/rejection/suspension with a reason. The decision survives reload.
- `/admin/guides`: online status comes from open Guide portal tabs in this browser. Heartbeats expire after 45 seconds and are removed on normal departure. This is local activity, not authenticated cross-device presence.
- `/admin/platform`: edit local platform name, homepage headline, description and support email; links lead to product, translation, gift, message, card and operational editors. Operational and translation drafts retain their existing preview behavior.
- `/admin/gifts`: create/edit weekly, monthly or yearly gift challenges with titles, dates and qualification rules. Current visible challenges appear on every Guide profile. Hide/show does not delete the challenge or award a prize automatically.
- `/admin/messages`: send to all guides or selected guides. Sent history includes recipients. Only matching recipients see each message in their profile and local notification dialog. An all-guide message also appears for future local applicants.
- `/admin/qr-cards`: select a guide, set the headline/subtitle/color, optionally upload artwork, and publish or hide the card. Each card contains the guide's name and unique demo code, plus a scannable QR. Guide profiles provide an actual PDF download at 85.6 × 54 mm; print at actual size.
- `/guide/profile`: choose a local demo profile to review its status, gifts, messages and assigned card. Profile changes persist locally. Other portal metrics and older sharing tools still illustrate the original fixture guide, as disclosed on the profile.

## Storage and QR boundaries

`src/features/platform/store.ts` coordinates the versioned `ixitri-platform-demo-v1` localStorage record through React's external-store subscription and browser storage events. Admin and Guide pages on the same origin share updates. Changes survive navigation and reload, but clearing browser site data removes them. Another browser/device or port does not share them. This storage is for sample data; it is not a secure account database, authenticated audit history or financial ledger.

The new PDF card uses an embedded JPEG canvas image with a real generated QR. The existing GUIDE_ABDE card opens its fixture storefront; other card codes open a catalog referral preview. A local application does not provision a production referral store or verified Etsy coupon. Localhost cards are for the same machine. PDFs include the demo/coupon boundary.

## Verification

Production webpack build, TypeScript and ESLint checks passed. The complete Admin, Partner, marketplace, storefront and new workflow browser suite passed 29 tests, including cross-tab application notifications, persistent approval, presence departure, targeted/broadcast messages, gifts, device images, local homepage edits, responsive layouts, and decoding the QR from the JPEG embedded in the downloaded PDF. Existing financial and coupon tests continue to enforce that local actions do not change verified orders or wallets.

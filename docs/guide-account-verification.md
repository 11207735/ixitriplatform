# Guide accounts, bank details and messages

With shared storage enabled, `/guide/register` saves a pending application on the server. Admin sees new applications in the notification bell and `/admin/applications`, including name, email, WhatsApp number, city, language and bank details before the verification code. Admin can copy the code or open WhatsApp with a prepared message; Admin sends it manually.

Bank account information contains only account holder name and RIB. The name must match the signup full name, ignoring case, accents and repeated spaces. The RIB must contain exactly 24 digits; spaces are removed before saving. This compares the supplied names and validates the RIB format; it does not check ownership with a bank. Shared registration requires an account password (10–128 characters). Only a salted scrypt hash is saved in a separate credentials table; passwords and hashes never enter PlatformState, Admin exports, browser storage or storefront responses. The isolated browser preview still discards sample passwords.

Applicants receive an HTTP-only signed application cookie. Only that application's name, status and attempt count are returned to the applicant; verification codes remain in Admin. A valid code activates the account and establishes a private guide session for 24 hours. The application cookie is consumed on activation and cannot be used to renew an approved account’s session. Three incorrect codes stop verification, including through direct API requests and after reload. The guide sees a personalized stopped-verification message and a Call Support link to the configured IXITRI WhatsApp number.

Admin uses **Try again · new verification code** on the application to clear the attempts and generate a different code. The guide's open verification form detects the reset automatically. Pending application sessions last 30 days. Guides can resume an application on another device by signing in with their email and password. Once Admin approves an account, the guide signs in with the same credentials.

The guide header opens a reference-style profile menu with the guide’s name, email, IXITRI Partner label and location. Edit Profile is the only profile-editing link; Profile settings is removed from the navigation rows. Profiles are locked by default. The guide requests editing access, Admin approves or denies it in **Admin → Guides → Profile edit requests**, and an approval allows one saved update. Saving applies the profile changes immediately across devices and locks editing again. The server rejects saves without a current approval grant.

Product edits from the product catalog or a guide-shop editor update the shared product record. Prices, images, descriptions and other product fields follow the shared record across guide shops. Recognizable legacy shop copies retain their existing IDs and URLs while following the shared product. Store branding, product selection and collections remain per shop.

The guide dashboard defaults to **Weekly**, covering Monday through today in Africa/Casablanca. All, Daily and custom date filters remain available.

Admin can pin a new or previously sent message. Pinned messages appear first in the guide inbox and dashboard preview. Only Admin can delete messages, using Sent messages on `/admin/messages`. Deletion removes the message from Admin history and all recipient guide dashboards, survives reload and cross-device sessions, and preserves financial records. Guides have no delete controls, and guide deletion API requests are refused.

All messages, including pinned messages, expire after 30 days. Expired message content is removed from shared storage when it is read or saved, and from browser storage as the local workspace refreshes. Open shared workspaces poll every two seconds; local subscriptions check every 30 seconds. Old transfer records do not recreate expired notices. Sales confirmations, earnings, guide counters and bank transfer records are retained.

`tests/shared/guide-onboarding.spec.ts` covers server-side bank validation, separate Admin and applicant browsers, three-attempt lockout, reset, code privacy, authenticated activation, pinning, Admin-only deletion and message expiry with financial records preserved.

## Password login and existing accounts

`/guide/login` always displays the sign-in form, even with shared storage enabled or an active session. Guide sessions have a fixed 24-hour deadline enforced by both the server token and cookie. Dashboard polling does not renew the deadline. Expired sessions redirect to login and ask for the account password; older 30-day session tokens are rejected. Sign-out clears guide, application and password-setup cookies.

Existing guides whose passwords were never saved use the private link supplied by Admin to set a password once. The link opens login with a signed, HTTP-only, 15-minute setup cookie; an email alone cannot set a password. After setup, private links lead to normal password sign-in and cannot renew sessions or overwrite an existing password. Legacy pending applicants without credentials receive the same setup step after code verification. Existing passwords cannot be recovered from the old preview because they were never stored. Contact IXITRI Support for access assistance.

Registration checks existing email addresses without case sensitivity and tells an existing guide to sign in instead of creating a second account. Password sign-in rejects incorrect credentials, respects approval status and throttles repeated failures using persistent limits. Credentials are saved atomically with new applications and remain separate from editable workspace data.

New product forms and new guide wallet balances default to USD. Editing existing products preserves their recorded currency and amount.

`tests/shared/guide-password-login.spec.ts` covers first password setup, login availability, wrong passwords, session expiry in an open dashboard, legacy token rejection, link/application-cookie bypass rejection, duplicate emails, pending applications, credential privacy and throttling.

## Account directory and password recovery

**Admin → Guide Accounts** (`/admin/guide-accounts`) searches guides by name or account email, ignoring case and surrounding spaces. The account details show submitted name, email, WhatsApp number, city, guiding area, preferred language, payout method, bank account holder and RIB, plus account status, referral code and account dates. Passwords remain private and cannot be displayed.

**Forgot password?** below the login button requires only the email field. It opens the configured IXITRI WhatsApp contact with a message containing that email. The guide sends the prepared message manually; the app does not send it automatically.

For an approved guide, Admin can create a private password reset link, copy it or open WhatsApp with a prepared reply. These links expire 15 minutes after creation, can be used once, and are replaced when another link is created for that guide. The server saves only a SHA-256 digest of each random reset token in a separate table. Opening a link sets an HTTP-only reset cookie and redirects to login, where the guide chooses and confirms a new password. Creating or opening a link leaves the current password working until the reset is completed. Completion saves a new salted password hash, consumes the reset grant, invalidates previous guide sessions and creates a new 24-hour session. Reset links are unavailable in the browser-only demo.

`tests/shared/guide-account-recovery.spec.ts` covers directory search and registration details, mobile layout, the prepared support message, Admin and origin checks, replaced and used links, password replacement, old session invalidation and credential privacy.

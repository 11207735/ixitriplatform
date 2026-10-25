# Confirm sell and monthly guide payments

Open **Admin → Confirm sell** (`/admin/confirm-sales`). Enter the guide’s promo code (case insensitive), choose a product, enter the quantity, and click **Confirm sell**. A sale defaults to one item. The product’s saved commission supplies the per-sale amount; the Morocco Scrapbook Template defaults to **$5 per sale**. Optional order references prevent duplicate confirmations. History appears below the form and follows the selected guide; clear the code to review every guide.

**Products → Set commission** changes a product’s commission and currency. Confirmation saves the product name and commission at that time. Subsequent product changes do not rewrite existing orders or earnings. Administrators can correct or delete confirmations in history; stale edits and corrections that would remove already paid earnings are rejected.

A confirmation updates the guide’s sale count, lifetime earnings, current unpaid earnings, Orders tab and recipient-specific “Confirmation sells” message. Admin → Orders and Commissions display the same confirmation records. Dashboard amounts show their currency symbol and shrink when their integer part has five or more digits. Different currencies remain separate throughout earnings, progress and payments.

**Admin → Guide Wallets** shows every guide’s confirmed sales and earnings for the selected month, a weekly breakdown, unpaid earnings and transferred totals. **Weekly progress & history** opens the complete sale and transfer records. **Record transfer** preselects that guide and shows monthly and weekly progress before recording payment.

Transfer dates default to month end and can be recorded on any calendar day. Future transfers cannot be marked paid. The default reference uses the guide’s full uppercase name and their total number of transfer records plus one: `GUIDE_ABDELILAH_MONTASSIR_1`. Changing guides regenerates the default; editing a transfer keeps its saved reference. Paid records reduce unpaid earnings once; processing and failed records do not. Editing a paid record recalculates balances. Duplicate references and payments exceeding unpaid earnings in that currency are rejected.

With shared storage enabled, authenticated sale and transfer endpoints save against the current server revision, retry revision conflicts and handle repeated request IDs without duplicate credits or payments. Guides receive only their own confirmations and transfers. In local preview mode, records persist in the browser. Recording a transfer saves its details and informs the guide; it does not initiate a bank payment.

## Private guide access

After selecting an approved guide, Admin can choose **Copy guide dashboard link**. For existing guides without a saved password, it opens a one-time password setup flow. Once a password exists, the link opens normal password sign-in. Access links expire after seven days; setup cookies last fifteen minutes and authenticated guide sessions last twenty-four hours. Guide Logout clears session, application and setup cookies. Guide portals poll for Admin updates and redirect to sign-in when the session expires. See [guide account verification](guide-account-verification.md).

The guide’s Overview displays the navigation menu. Other guide pages replace it with **Back to dashboard**. Wallet shows monthly progress, weekly earnings, confirmed sales and transfer history.

## Validation

`npm run test:e2e -- tests/confirmed-sales-progress.spec.ts tests/guide-dashboard.spec.ts tests/guide-navigation.spec.ts tests/guide-transfers.spec.ts`

`npm run test:shared -- tests/shared/sale-confirmations.spec.ts`

Shared tests use isolated credentials and databases; they do not use the values from `.env.local`.

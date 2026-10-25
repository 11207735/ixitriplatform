# Verified Etsy sales reconciliation (future phase)

## Planned administrator interface

Record Etsy Order ID, Etsy Shop ID, applied promo code, product and Etsy line item ID, amount in minor units with currency, order date, authentic evidence, verification status, attributed guide, commission snapshot and commission status. The Admin Dashboard UI phase presents searchable synthetic order records, a local reconciliation draft form and review details. Protected evidence upload and approval/rejection controls remain disabled. Typed demo data can prepare an awaiting-evidence draft but can never verify an order or credit a commission.

## Workflow

1. An authorized administrator obtains authentic Etsy order evidence through a supported workflow: an order export, receipt verified against Etsy, or a future supported API. Typed Order IDs, screenshots or coupon claims alone cannot establish authenticity. Retain a private evidence reference, hash, provenance and verifier audit record. Choose and confirm a supported source that actually supplies the applied coupon; do not assume any export/API exposes it.
2. Validate shop ownership, order/line identifiers, applied coupon, date, products, integer amounts and currency against the evidence. Deduplicate by shop/order and shop/order/line. Re-import updates review state with audit history, never duplicates credits. Missing coupon evidence stays awaiting evidence or under review.
3. Resolve the normalized applied code using the permanent registry including retired registrations, consistent with assignment time. Match to the original approved guide. Unknown or ambiguous codes require investigation; do not guess. One Etsy order can belong to at most one guide, even if multiple line items are present. Conflicting guide attribution requires controlled audited correction, reversing earlier entries before any authorized replacement.
4. Verify completion and product eligibility. Reject or hold canceled, refunded or disputed orders. Save verified evidence, attribution and snapshot of the versioned product commission policy in one future transaction. An eligible verified line earns an immutable pending commission, for example USD 300 or 500 minor units.
5. After the policy’s settlement delay and documented refund review, transfer eligible pending value to available using paired ledger entries. Never make time passage alone sufficient. Recheck order state before payout reservation.
6. Refunds, cancellations, disputes and manual corrections append reasoned reversing entries with links to evidence and original earnings. Handle partial refunds with a documented policy before enabling settlement; no automatic full earnings for unresolved partial refunds. Payout adjustments preserve all historical paid records.
7. Wallet and payout services derive balances from trusted ledger entries. Idempotent reservations prevent duplicate requests and concurrent overspending. Payout processing is outside Phase 01.

## Review and audit

Verification statuses: awaiting evidence → under review → verified or rejected. Verified records that acquire refund/dispute evidence are held for adjustments and settlement is blocked. Every manual correction/approval records authenticated administrator, timestamp, reason and before/after state. Evidence provenance and verification are server controlled; receiving `verificationStatus: verified` from a browser never grants authority.

Before implementation, define supported Etsy evidence access, shop ownership verification, refund/dispute observation cadence, settlement delay, partial refund rules, commission currency policy, correction approval rules and retention. Until those decisions are implemented, neither preview code nor clicks create earnings.

# TalkAfrica crowdfunding

Implemented routes:

- `/equip-the-story-tellers`: shareable homepage feature link, following Emergence's behavior of opening the homepage directly at its section. Includes campaign-specific social metadata; donation actions open the secure campaign form.

- `/donate` and `/campaigns/equip-the-story-tellers`: campaign, Paystack checkout, OPay transfer details, badges, top 5 and latest 10 supporters. Received amounts, financial targets and progress totals are private.
- `/api/donate`: server initialization, minimum ₦500 for online donations, five attempts per IP per minute in the shared database. The custom amount field is always visible; no minimum amount hint is shown on the form.
- `/api/paystack/webhook`: raw-body HMAC SHA512 validation, amount/currency/reference checks, atomic idempotent settlement.
- `/donate/thank-you`: server-side Paystack verification; never settles donations. An HttpOnly checkout cookie limits access to the originating browser. Sharing uses the campaign URL, never the payment reference.
- `/admin/campaigns`: super-admin campaign editor, donation search/CSV, supporters and visibility controls, offline entry, editable transfer settings.

## Initial setup

1. Run `npm run db:campaigns` against the Supabase `DATABASE_URL`. The runner is transactional, tracks application, refuses to overwrite pre-existing campaign tables, and can be rerun safely. The migration creates the campaign **paused with no goal**. SQL is in `supabase/migrations/20261204_crowdfunding.sql`. Do not use `drizzle-kit push` to provision this feature: it cannot install its RLS and views.
2. Add `PAYSTACK_SECRET_KEY=sk_test_…`, `PAYSTACK_PUBLIC_KEY=pk_test_…`, `PAYSTACK_ALLOW_LIVE=false` to ignored local `.env` and Vercel environment settings. No keys are committed. `PAYSTACK_PUBLIC_KEY` also stays server-side because hosted checkout does not need a browser key.
3. Set `SITE_URL` to the canonical origin. For local payment tests, use your HTTPS tunnel origin, so Paystack can reach the webhook and redirect to the same browser cookie. Paystack hosted checkout is used for mobile compatibility.
4. In the Paystack test dashboard, set webhook URL to `https://YOUR-ORIGIN/api/paystack/webhook`. Enable Paystack's customer payment receipts so donors receive email receipts. No custom email sender is required by this integration.
5. Sign in with an existing super-admin account, open `/admin/campaigns`, set the real fundraising goal, review the flyer-derived OPay/contact details, and activate the campaign. New ordinary admins cannot manage donations.

Financial admin access also replaces the previous admin-ID cookie with a random, expiring, server-validated session. Existing sessions must sign in again once after deployment. Only token hashes are stored in the RLS-protected `admin_sessions` table; logout revokes the session. No new signing secret is needed.

The schema migration was applied to the connected database during implementation. A successful test-mode card donation, signed webhook settlement, read-only callback verification and Paystack receipt delivery were verified. Bad signatures, altered amounts and webhook replay were also checked. Temporary test campaign records were removed after verification.

## Branded receipt preview

Super admins can open **Preview receipt design** from `/admin/campaigns`, or visit `/admin/campaigns/receipt-preview`. It renders fictional sample data, is uncached and requires super-admin access directly on the endpoint. It never looks up a donor or sends email.

The server-only template is `src/lib/server/email/donation-receipt.ts`. It provides HTML and plain text with TalkAfrica's orange, black and square-edged editorial design. Only the recipient's own donation amount appears; campaign totals and goals are excluded. HTML values are escaped, and pending or failed donations cannot be rendered as receipts.

This template is not connected to email delivery and does not change Paystack's native receipt. Keep Paystack customer receipts enabled until custom delivery has been configured and verified.

Recommended delivery setup: create a [Resend](https://resend.com/) account and [verify a sending subdomain](https://resend.com/docs/dashboard/domains/introduction), such as `updates.talkafricang.com`. Add the exact DNS records Resend supplies. Use a sender such as `TalkAfrica <receipts@updates.talkafricang.com>` and an existing monitored address for replies. Once verified, configure its sending API key privately in Vercel and the local environment, then connect delivery to confirmed donations with durable deduplication and retries. Do not send from the browser or the callback page. Review duplicate receipt settings before enabling custom delivery.

## Privacy and recognition rules

All money is integer kobo in Postgres. Base tables have RLS enabled and no anon/authenticated read or write grants. Public views project only campaign metadata, public transfer settings, and filtered recognition. Donation amounts, goals, totals, counts and badge thresholds are absent from public campaign data. Supporter views always return a null amount, including for legacy gifts that allowed public amounts. The financial aggregate view and private rollup are not granted to public roles. Admin reporting still uses the original financial values. No donor email, note, reference, raw donor name for anonymous gifts, or identity grouping key appears in public API responses. This policy is applied by `20261205_private_campaign_amounts.sql`, tracked by `npm run db:campaigns`.

Only successful donations count. Ranking combines gifts by trimmed, lowercased email **per campaign**, including manual gifts with that email. Manual donations without an email count as distinct donors; names alone do not establish identity. The first 10 distinct visible successful supporters earn Founding Supporter. Ranking ties use first payment time and a stable record tie-breaker. Badge thresholds are editable in naira and stored in kobo. `Just donated` expires after 24 hours using database time.

For conservative privacy, an anonymous gift makes that donor's combined public recognition anonymous. All amounts are private regardless of earlier donor display preferences. Admin-hidden entries are excluded from the wall, rankings, tiers and founding order, while their payments remain included in private financial totals and the donor count. The donor wall refreshes every 20 seconds while visible. The homepage loads the same filtered endpoint independently of the existing editorial page cache.

Offline entry defaults to anonymous, and amounts are always private. Tick the public-name consent box only after receiving the donor's consent. Supply the donor's email when known to combine online/offline recognition. Offline form submission uses a unique token to prevent double recording on replay. Notes are private. CSV exports are super-admin-only, uncached, and escape spreadsheet formulas.

## Verification

Run:

```sh
npm run test:campaigns
npm run test:campaigns:db
npm run check
npm run build
```

On Windows without symlink privileges, use `npm run build:windows`. This confines a directory-junction compatibility shim to Vercel's function output. Normal Vercel/Linux builds continue to use `npm run build`.

The database test uses an isolated campaign within a transaction and rolls back every fixture. It checks cumulative ranking, privacy, hidden entries, failed/pending exclusions, manual totals, distinct founding donors, live threshold edits and actual public-role privileges.

Provider acceptance checklist:

- [ ] Complete a donation using a test card from [Paystack's testing guide](https://paystack.com/docs/payments/test-payments/). Verify the signed webhook changes the pending row to success.
- [ ] Deliver a bad signature and confirm HTTP 401; replay a valid success event and confirm totals do not change twice.
- [ ] Change the event amount/currency and confirm rejection without settlement.
- [ ] Confirm the callback reports Paystack's verified result and waits for the webhook before totals update.
- [ ] Confirm anonymous names and hidden amounts on the public wall, leaderboard and homepage; check raw JSON contains no donor emails.
- [ ] Record a confirmed offline gift, verify totals and combined badges, then hide/restore the entry.
- [ ] Check the form at 320px width and the account copy button over HTTPS.
- [ ] Verify Paystack sends the customer receipt. Check a bank-transfer/USSD test as well as a card.
- [ ] Inspect `.svelte-kit/output/client` for the actual secret value (without printing it). Neither secret nor public Paystack keys are needed in the client bundle.

## Switch to live

1. Complete the test checklist, review goal, account and contact settings, and confirm your Paystack business is approved.
2. Configure the **live-mode** webhook URL and customer receipts in the Paystack dashboard.
3. Replace both environment keys with the matching live pair and set `PAYSTACK_ALLOW_LIVE=true` in Vercel production only. Keep preview/local deployments on test keys. Redeploy; switching keys does not reuse test payment references.
4. Make a small real donation, confirm webhook settlement and the emailed receipt, then verify dashboard reconciliation. Retain all settled donations for the financial record.

Official integration references: [Paystack webhooks](https://paystack.com/docs/payments/webhooks/), [verification](https://paystack.com/docs/payments/verify-payments/), [transaction API](https://paystack.com/docs/api/transaction/), [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security).

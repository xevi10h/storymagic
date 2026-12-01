# Stack & infrastructure (Meapica)

> The full stack table, data model and file tree live in `docs/technical-architecture.md`;
> the image engine in `docs/generation-pipeline.md`. This file holds infrastructure
> runbooks that change how things are deployed.

## Supabase Storage buckets

| Bucket | Access | Holds |
|---|---|---|
| `illustrations` | **Private** | Every generated image of a child: avatar portraits, character sheets, scenes, covers |
| `showcase` | Public | Marketing copies only: is_showcase example books, waitlist covers, style samples, blog images, mock art |
| `book-pdfs` | Private, server-only (client policies dropped 20260930160000) | Rendered PDFs (digital download + Gelato print files), 1 h / 7 d signed URLs |
| `child-photos` | Private, server-only (no storage policies) | The child's photo (flagged feature): bytes read server-side, never a URL; deleted after the early child sheet, hourly purge ≤ 24 h |

## Private illustrations (2026-09-27)

Illustrated likenesses of real children were world-readable by URL, forever. Now:

- **DB stores object paths** ("illustration refs"): `stories.cover_image_url`,
  `stories.character_portrait_url`, `characters.avatar_url`, `story_illustrations.image_url`,
  and `generated_text.imagePlan.avatarUrl` / `imageAssets.*`. Legacy rows holding the old
  public URL keep working (`illustrationPath()` parses the path out).
- **Ownership comes from the path**, never from a user-editable column:
  `{storyId}/…` → story owner · `portraits/{userId}/…` → that user · legacy
  `portraits/{uuid}/…` → only when one of the user's own rows references it.
- **Signed URLs** (`src/lib/storage/illustration-urls.ts`, batch `createSignedUrls`):

  | Consumer | How | TTL |
  |---|---|---|
  | Book preview / flipbook (`GET /api/stories/[id]`) | `signStoryRowImages` (owner via RLS query + `user_id`) | 1 h |
  | Dashboard avatars (`GET /api/dashboard`) | `signIllustrationRefs` + `userAccess` | 1 h |
  | Generating screen (`GET /api/stories/[id]?light=true` → `preview_progress`) | `signPreviewProgress` (owner via RLS query + `user_id`), stable `key` per image so polls don't swap images | 1 h |
  | AI portrait (`POST /api/characters/portrait`, not used by the v2 UI) | signed on upload; re-sign own refs via `POST /api/illustrations/sign` | 24 h |
  | OpenAI references, QA judge, PDF render (preview, final, print) | `toServerFetchUrl` (service role) | 10 min |
  | Gelato | never sees illustrations: images are embedded in the print PDFs (`book-pdfs`, 7-day signed URL) | — |
  | Showcase / examples / landing / OG / waitlist | `toShowcaseUrl` → public `showcase` mirror (never signed: cached pages + OG) | public |
  | Emails | contain no child imagery | — |

- **Anonymous guests** are `authenticated` Supabase users with a uid, so they own their
  stories/portraits exactly like registered users.
- **next/image** only optimizes `/storage/v1/object/public/**` (`next.config.ts`): the
  optimizer caches by full URL for max(minimumCacheTTL, upstream max-age = 1 year), which
  would outlive a signature. Children's images render with plain `<img>`.
- **Input hardening**: `POST /api/stories` stores only the caller's own portrait path;
  `/generate` re-checks it before using it as a reference. The child photo is addressed only by
  a `child-photos` object path (`{userId}/{uuid}.jpg`, regex + ownership + open consent row), so no
  client-supplied URL is ever fetched. The pre-rendered avatar anchor is a `/images/avatar/…` path
  (strict regex) fetched only from our own site (`NEXT_PUBLIC_SITE_URL`), never from a request-derived host.
- Storage RLS (`20260927140400_private_illustrations.sql`): all old policies mentioning the
  bucket dropped; owners may SELECT their own story folders / `portraits/{uid}/`; no client
  writes (uploads are service-role only).

### Deploy order — creation flow v2 (do not reorder)

Six migrations, all dated 2026-09-27. Apply them **one at a time** (Supabase MCP `apply_migration`,
which records the version, or the SQL editor followed by
`supabase migration repair --status applied <version>`), never with a single `supabase db push`:
`20260927140400` must wait until the new code is live.

| Version | File | When |
|---|---|---|
| 20260927140000 | `child_photos.sql` (private bucket, `photo_consents`, purge RPC) | before the deploy (additive) |
| 20260927140100 | `streaming_preview.sql` (`character_preps`, `stories.character_prep_id`, `stories.preview_progress`) | before the deploy (additive) |
| 20260927140200 | `character_look_traits.sql` (`characters.glasses`, `characters.freckles`) | before the deploy (additive) |
| 20260927140300 | `showcase_bucket.sql` (public `showcase`) | before `publish-showcase` |
| 20260927140400 | `private_illustrations.sql` (flip + owner policies) | AFTER the deploy |
| 20260927140500 | `illustration_paths_backfill.sql` (URLs → paths, idempotent) | any time after 140400 |

1. **Apply** 140000, 140100, 140200 (additive; the old code ignores them).
2. **Apply** 140300 (creates public `showcase`).
3. **Run** `npx tsx --tsconfig tsconfig.json scripts/publish-showcase.mts --dry-run`, then without
   `--dry-run` (copies showcase stories, waitlist covers, style samples, blog images; rewrites
   blog rows to the showcase URL). Must precede the deploy: the new code serves every public
   page (landing, `/examples`, OG, waitlist) from `showcase`.
4. **Env (Vercel prod):** `CRON_SECRET` set (both crons need it); `NEXT_PUBLIC_SITE_URL=https://meapica.es` (avatar anchors are fetched from it); `NEXT_PUBLIC_PHOTO_UPLOAD_ENABLED`
   unset/false until the DPIA + OpenAI DPA are signed.
5. **Deploy the code** (works with the bucket still public: signed URLs also work on public buckets).
   Check `/examples`, landing BookCollection, waitlist page, blog; create a book end to end
   (protagonist → prepare → story → generating screen shows images → preview).
6. **Apply** 140400 (flip `illustrations` to private + owner read policies).
7. **Apply** 140500 whenever convenient.
8. Smoke test: preview of an existing story, dashboard avatar, a new book's generating screen and
   preview, `/examples/[slug]`, an old public illustrations URL → 400. `GET /api/cron/purge-photos`
   with the bearer secret → 200.

**Rollback:** `update storage.buckets set public = true where id = 'illustrations';` (code keeps working).

**Operational rule:** after flagging a story `is_showcase = true`, re-run `scripts/publish-showcase.mts`
(otherwise its images 404 on public pages). Unflagging does not delete the public copy.
Showcase stories may be `ready` or `ordered` (`SHOWCASE_STATUSES` in `src/lib/showcase.ts`). Current
examples (showcase v2, 2026-09-30): Martí/space, Aitana/pirates, Noa/forest, Leo/dinosaurs, Lucía/castle
(ES originals made by the production pipeline, owner `showcase+examples@meapica.com`) plus ca/en/fr copies that
reuse the same art rows with translated text (`story_decisions.showcaseTranslationOf` = the ES id); ids in
`docs/product-spec.md` › Showcase curation. The mirror also copies each book's hero portrait and adventure map
(`generated_text.imageAssets.finalHero/finalMap`) for the example PDF.

Known residuals: legacy portraits (`portraits/{uuid}/…`) can be re-signed by any user who
writes that path into their own character row — only possible for someone who already had the
old public URL. A preview tab left open > 1 h shows broken images for pages not yet loaded
(reload fixes it). `illustration_library` (unused cache table) was not migrated.

## Child photo mode (ON in prod since 2026-11-08)

`NEXT_PUBLIC_PHOTO_UPLOAD_ENABLED` is inlined at **build** time: changing it in Vercel does nothing until a new
deployment is built. Off = no photo tab, upload/photo-portrait answer 400/404, and every public text says no photo
is used (privacy sections 2/4/5/8 `…TextNoPhoto`, ad landings, home steps, `/about`, `/llms*.txt`, likeness guide).
On = all of them switch to the photo wording in the same build. No migration is pending: bucket `child-photos`,
`photo_consents`, `list_expired_child_photos` and `character_preps.had_photo` are in prod since 2026-09-27.

Flow when on (reworked 2026-11-09): upload (consent row `PHOTO_CONSENT_VERSION` 2026-11-09, EXIF strip, private bucket)
→ the parent presses «Crear su personaje» (an unused upload stays until the hourly purge, ≤ 24 h, or «Quitar la foto»)
→ `POST /api/characters/photo-portrait` (maxDuration 90; same guards as the portrait route + BotID route `photo_portrait`,
registered in `src/lib/botid/routes.ts`) → OpenAI Images edits (`PORTRAIT_IMAGE_*`, default `gpt-image-2.5-flare` medium
1024², `buildPhotoPortraitPrompt`: photo = identity only, 2 pre-rendered avatars of the same gender/age band = style only, avatar composition) → photo deleted the moment the render
returns (a failed render keeps it for a retry; hourly `purge-photos` cron ≤ 24 h either way) → drawing stored in
`portraits/{uid}/…` → traits read from the drawing (`deriveTraitsFromPortrait`, `PHOTO_TRAITS_MODEL`, default `gpt-5.4-mini`,
strict schema of builder ids; on failure `traits: null` = neutral Bible via the `PORTRAIT_LOOK` marker) → response `{ portraitUrl, portraitPath, traits }`. The parent sees the
drawing in the protagonist circle; prepare and stories receive `portraitUrl` (the drawing is the face anchor of the sheet and,
as `characters.avatar_url`, of the final book via `finalFaceAnchor`) and the drawing's traits (Bible text). Prepare refuses
`photoPath`. Cost per photo portrait (real run 2026-11-09, 3 references): image $0.044 + traits $0.0014, ~15 s. MOCK_MODE returns a picsum
drawing + builder-default traits and still deletes the photo. Processor: OpenAI Ireland Ltd.
(EEA customers' contracting party under the Services Agreement and DPA). Default API retention: abuse-monitoring logs
up to 30 days; `/v1/images/edits` keeps no application state and both image models are on OpenAI's ZDR-compatible list,
but image inputs flagged by OpenAI's CSAM classifier are kept for manual review even under ZDR (developers.openai.com
› Your data, checked 2026-11-07).

**Enable (owner first, then deploy):**
1. EIPD done: `docs/dpia-child-photo.md` (2026-11-08). Execute OpenAI's DPA (Ironclad form linked from openai.com/policies/data-processing-addendum) for the org that owns
   `OPENAI_API_KEY`; complete the EIPD/DPIA (minors < 14 + generative AI); optionally ask OpenAI sales for ZDR on
   the Images endpoints (approval-based). With ZDR approved, change the «hasta 30 días» lines (privacy section 5,
   section 8, `crear.photo.modalText`, 4 locales) before enabling.
2. Vercel prod env: `NEXT_PUBLIC_PHOTO_UPLOAD_ENABLED=true`; `CRON_SECRET` already set (purge cron).
3. Rebuild: push the commit to `main` (or `vercel --prod` of the current commit); the env change alone is not enough.
4. Smoke with a phone (headless gets BotID 403): photo tab visible, upload → drawing in the circle → preview; check that
   `photo_consents` gets the row and `deleted_at` is set within minutes; `/es/legal#privacy` shows the photo section 8.
5. Rollback: set the variable to `false` and rebuild; the purge cron keeps running either way.

## Payments — Stripe (2026-09-28)

**Account:** Meapica has its own Stripe account (not Constrack's). Sandbox `acct_1UKcQsBD04FISl5u`
("Meapica sandbox", ES/EUR). Live `acct_1UKcQRAyKcfLUpfG` ("Meapica", descriptor "MEAPICA"),
activated and configured 2026-09-28 (setup script run; live webhook `we_1UKekqAyKcfLUpfGWsbB0sRn`).
Seller on invoices: Xavier Huix Trenco (autónomo), NIF 41649433K, Carrer Aribau 140, 5º, 08036 Barcelona.

**Setup is code:** `STRIPE_KEY=sk_… npx tsx --tsconfig tsconfig.json scripts/stripe-setup-catalog.mts --webhook-url=https://meapica.es/api/webhooks/stripe`
(idempotent, `--dry-run` available) configures, on the account behind the key:
- Stripe Tax: head office Barcelona, ES registration `standard` / `small_seller` (Spanish VAT also on
  EU digital sales while under the 10 000 € OSS threshold; switch to OSS with the gestor when crossed),
  default `tax_behavior: inclusive`. Verified: 4 % (`reduced_rated`) for both tax codes, 0 % Canarias.
- Seller tax id `es_cif 41649433K` (printed on invoices).
- Catalog = `STRIPE_CATALOG` in `src/lib/pricing.ts` (single source): 5 VAT-inclusive Prices with lookup
  keys `meapica_{digital_pdf,softcover,hardcover,extra_copy_softcover,extra_copy_hardcover}`
  (9,90 / 34,90 / 49,90 / 19,90 / 29,90 €) + `meapica_upgrade_{softcover,hardcover}` (25,00 / 40,00 €, PDF→print
  upgrade; created in TEST 2026-09-30, **run the script with the live key at deploy** — until then the upgrade
  offer is hidden, never mispriced), tax codes `txcd_10302000` (digital book) and
  `txcd_35010001` (children's book). Changing an amount: edit `STRIPE_CATALOG`, re-run the script
  (new Price takes the lookup key, old one archived). The server refuses to sell if a Price's
  amount/tax behaviour drifts from the code (`getStripeCatalog`).
- Coupons (2026-10-09, `src/lib/promo-codes.ts`): `meapica_referral_10` (10 € amount_off EUR, applies_to the
  softcover + hardcover products) and `meapica_voucher_{hardcover,softcover,digital_pdf}` (100 %, applies_to that
  format's product), plus catalog Prices `meapica_voucher_{digital_pdf,softcover,hardcover}` (9,90 / 34,90 / 49,90 €,
  same tax codes as the books). Created in TEST 2026-10-09; **run the script with the live key at deploy** (until
  then referral codes and vouchers stay hidden). Coupons are immutable: a wrong one is reported, delete + re-run.
  Promotion codes are created by the app (one per order / reward / voucher), never by the script.
- Webhook endpoint (events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
  `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`,
  `charge.dispute.created`); a NEW endpoint prints its signing secret once. **The last two events are
  new (2026-09-30): add them to the existing live + test endpoints (or re-run the script).**

**Christmas offer (2026-11-30):** the window below now ends 2026-12-22 and points to `meapica_christmas_2026` /
`meapica_christmas_2026_vouchers` / promotion code `NAVIDAD` (created on LIVE and TEST with the same setup script).

**Black Friday 2026 (owner 2026-11-13, `src/lib/black-friday.ts` = single source of the window):** coupon
`meapica_black_friday_2026` (20 % `percent_off`, `duration: once`, applies_to = the three book format Products resolved by
lookup key `meapica_{digital_pdf,softcover,hardcover}`, so never extra copies / upgrades / vouchers; `redeem_by` =
2026-11-30T22:59:59Z = 30 Nov 23:59:59 Madrid) + promotion code `BLACKFRIDAY` (`expires_at` = same instant,
metadata `kind: black_friday`). Created by `STRIPE_KEY=sk_… npx tsx --tsconfig tsconfig.json scripts/stripe-setup-black-friday.mts [--dry-run]`
(idempotent, creates only those two objects). **TEST: created 2026-11-13** (`promo_1UbHFaBD04FISl5uO3wrLbfW`). **LIVE: not
created yet — run it with the live key BEFORE deploying the branch** (live dry run 2026-11-13: products resolve, no
`BLACKFRIDAY` clash). Without it the site shows the Black Friday price but checkout charges the list price and
`alertOperator` emails the operator ("Black Friday code missing on this Stripe account" when the objects are absent,
"Black Friday code refused at checkout" when Stripe rejects it; 6 h dedupe each). End-to-end check against TEST (real sessions, expired at once):
`STRIPE_ENVIRONMENT=test STRIPE_SECRET_KEY_TEST=… npx tsx --tsconfig tsconfig.json scripts/check-black-friday-checkout.mts`
(PDF 7,92 · softcover 27,92 · hardcover 39,92 · softcover + extra copy 47,82 · hardcover + extra copy 69,82 €, verified 2026-11-13).
**Gift vouchers (2026-11-21):** the same script also creates coupon `meapica_black_friday_2026_vouchers` (20 %, same `redeem_by`,
applies_to = the three voucher Products, lookup keys `meapica_voucher_*`), applied directly (`discounts: [{ coupon }]`) by
`/api/gift-voucher/checkout` inside the window (`getPromotionSetup().blackFridayVoucherCoupon`); missing → full price +
`alertOperator` "Black Friday voucher coupon missing", refused → retried at full price + "…refused". **TEST: created 2026-11-21**;
the check script now also buys the 3 vouchers (7,92 / 27,92 / 39,92 €), redeems a softcover card for a 0 € softcover book and
confirms Stripe refuses card + BLACKFRIDAY on one session (verified 2026-11-21). **LIVE: not created yet** (dry run 2026-11-21
clean): run `STRIPE_KEY=<live key> npx tsx --tsconfig tsconfig.json scripts/stripe-setup-black-friday.mts` BEFORE deploying.
- Window: Spain dates 2026-11-13 → 2026-11-30 for rendering (`isBlackFriday(today)`), instants for checkout
  (`isBlackFridayAt(Date.now())`, never a UTC date). The [locale] layout passes its render date to client components
  (`SeasonTodayProvider` in `src/components/seasonal/SalePrice.tsx`), so the sale price is in the ISR HTML and the live client
  date corrects it after hydration (the layout never reads headers; dev `?now=` is applied client-side after hydration). Everything reverts on 1 Dec 00:00 Madrid without a deploy (pages hourly ISR,
  `/llms.txt` + `/llms-full.txt` moved to hourly, feeds hourly, coupon `redeem_by`).
- Pre-applied in `/api/checkout` (first book only: never reorders / post-purchase offers / `ownCode`) through
  `checkoutPromotions` (`src/lib/checkout/promotions.ts`, also behind `GET /api/checkout/promotion`, which tells the order
  screen when the buyer's Pack Reyes code wins so softcover shows 19,90 €) and `orderPromoCandidates`: the eligible code with the biggest saving on the book line goes first, the others are fallbacks
  when Stripe refuses one (softcover: Pack Reyes 15 € > friend referral 10 € > BF 6,98 € > creator 10 %; hardcover:
  referral 10 € > BF 9,98 € > creator; PDF: BF > creator). Creator link + BF: BF is applied and
  `metadata.creator_code` = the creator's code, so `recordOrderPromotion` still books the commission (10 % of the paid
  amount ex-VAT) and `scripts/social/creator-commissions.mjs` counts it.
- Known, accepted gap: `BLACKFRIDAY` typed by hand on a full-price reorder of the same format is accepted by Stripe (same
  Product; Stripe has no per-session exclusion). Not advertised anywhere on the site.

**Endpoints:** both modes point at `https://meapica.es/api/webhooks/stripe` (moved 2026-10-23: live
`we_1UKekqAyKcfLUpfGWsbB0sRn` from `.shop`, test from `meapica.com`); the route verifies with
`STRIPE_WEBHOOK_SECRET_LIVE` and `STRIPE_WEBHOOK_SECRET_TEST` and ignores events whose mode ≠
`STRIPE_ENVIRONMENT`. Test endpoint: `we_1UKdD8BD04FISl5urkd8gXlZ` (sandbox). The old Constrack live
endpoint `we_1T8hz2…` is obsolete once the new live account is in use.

**Env (Vercel production):** `STRIPE_ENVIRONMENT` (`live`), `STRIPE_SECRET_KEY_LIVE`,
`STRIPE_WEBHOOK_SECRET_LIVE`, `STRIPE_SECRET_KEY_TEST`, `STRIPE_WEBHOOK_SECRET_TEST` (the last two
already hold the Meapica sandbox values). No publishable key is used (redirect Checkout).

**Checkout:** `automatic_tax`, `invoice_creation` (factura with NIF; Stripe Invoicing fee applies),
`tax_id_collection` (customer may add a NIF → factura completa; a full refund issues a credit note =
factura rectificativa, `src/lib/fulfilment/payments.ts`),
locale es/en/fr (Stripe has no Catalan → es), shipping ES only, promotion codes allowed.
Payment methods are Dashboard-managed (no `payment_method_types`, since 2026-10-23; same for gift vouchers):
default config `pmc_1UKcQxAyKcfLUpfGBJ5zByeo` has card, Apple Pay, Google Pay (on 2026-10-23), Link, Klarna,
Amazon Pay on; Bizum requested 2026-10-23 ("Pending approval" by Stripe); PayPal and Revolut Pay off. Delayed methods complete unpaid and are fulfilled on `async_payment_succeeded`.
Invoices are not VeriFactu-compliant: move to a VeriFactu tool before the obligation applies (2027).

**Stripe-mode isolation:** local dev uses the prod database. Cron + pipeline only fulfil orders whose
`stripe_checkout_session_id` prefix matches `STRIPE_ENVIRONMENT` (`isOrderForActiveStripeMode`,
`src/lib/fulfilment/logic.ts`), so a paid test order is never printed by the live deployment.

**Local testing:** run the dev server with `MOCK_MODE=false NEXT_PUBLIC_MOCK_MODE=false
STRIPE_ENVIRONMENT=test STRIPE_WEBHOOK_SECRET_TEST=<stripe listen secret>` and
`stripe listen --api-key $STRIPE_SECRET_KEY_TEST --forward-to localhost:3013/api/webhooks/stripe`.
Real-purchase scripts: `e2e/_real-create.mjs` (guest → preview, ~$0.35), `e2e/_real-buy.mjs`
(Checkout with 4242…; `FORMAT`, `EXTRA=1`, `VIA_API=1`), `e2e/_real-api.mjs`, `e2e/_real-dash.mjs`.
Mocked UI suite: `npx playwright test e2e/paywall.spec.ts`.

### Deploy order — commerce block (2026-09-28)

| Version | File | When |
|---|---|---|
| 20260928120000 | `commerce_ready.sql` (statuses cancelled/refunded, download_token, consent, invoice, refunded_at, unique session id) | applied 2026-09-28 (additive) |
| 20260928120100 | `orders_no_client_insert.sql` (drop "Users can insert own orders") | applied 2026-09-28 after the deploy |

**Status 2026-09-28: LIVE.** Deployed (1770b50), live keys + webhook secret in Vercel, prod smoke test
OK (live session 79,80 € / IVA 3,07 €; expired event delivered → order `cancelled`). Remaining: one
real payment + refund by the owner; the old Constrack endpoint `we_1T8hz2…` was already disabled.

Go-live (done): activate the live account → run the setup script with the live key + `--webhook-url` →
set `STRIPE_SECRET_KEY_LIVE` / `STRIPE_WEBHOOK_SECRET_LIVE` in Vercel → deploy → apply 120100 →
one real live payment + immediate refund (owner OK) → disable the old Constrack endpoint.

## Accounts, admin & retention (2026-09-30)

**Supabase Auth (dashboard, not in git — owner applies):** custom SMTP = Resend (`smtp.resend.com:465`,
user `resend`); Email OTP length 6, expiry 3600; manual linking ON; Google provider ON; Site URL
`https://meapica.shop`; redirect allow-list `https://meapica.shop/**`, `https://www.meapica.shop/**`, `https://meapica.com/**`, `https://www.meapica.com/**`,
`http://localhost:3013/**`. Templates "Magic Link" and "Change Email Address" = `supabase/templates/*.html`
(+ `.subject.txt`).

**Anti-abuse = Vercel BotID + per-IP caps + daily cap (2026-10-27, replaces Cloudflare Turnstile).** Why: Spanish ISPs
block Cloudflare IPs during LaLiga matches (2026/27 season) and our ads deliver 20:00-23:00; `challenges.cloudflare.com` was
the only Cloudflare dependency (and 0 of ~55 Meta ad visitors passed the old step-3 Turnstile modal). Nothing visible anywhere.
- **BotID** (`botid` 1.5.11, Kasada; first-party script under `/149e9513-…/`, Vercel routes it in prod, `withBotId` in
  `next.config.ts` for `next dev`; the middleware matcher skips that prefix). Browser: `src/instrumentation-client.ts`
  → `initBotId` patches fetch/XHR for the same-origin routes in `src/lib/botid/routes.ts`. Server: `refuseBot()`
  (`src/lib/botid/server.ts`) = one `checkBotId()` per call, **Deep Analysis** on every route (level set in code, must match
  client and server; dashboard toggle not needed). Cost on our Pro plan: **$1 per 1,000 checks** (~3-4 per visitor who reaches a
  preview ≈ $0.004); Basic would be free. Protected (POST): `/api/auth/guest-session`, `/api/auth/email-otp`,
  `/api/characters/prepare`, `/api/characters/portrait`, `/api/stories/*/generate`. Bot → 403 `bot_detected`.
  Logs: `[botid] <route> human|bot` (Vercel logs; also Firewall tab › BotID filter). `next dev` always answers human
  (`BOTID_DEV_BYPASS=BAD-BOT npm run dev` forces bot); preview deployments run the real check. A request without the
  headers (curl, headless scripts such as `e2e/_prod-smoke.mjs` or ad screen recordings on prod) is a bot in prod.
  Env (server, optional): `BOTID_MODE=monitor` = log bots but let them through (emergency valve if real visitors get
  403s; redeploy after changing). If `checkBotId()` itself fails, the request is allowed and logged.
  **Prod: `BOTID_MODE=monitor` since 2026-10-27** (deploy 4da6317, set by the owner, sensitive var). Prod smoke the same
  day: headless Instagram-UA run logged `[botid] guest_session|prepare|email_otp bot (monitor: allowed)`, all 200.
  **Review 2026-10-30:** share of `bot` vs `human` lines on real ad traffic → switch to enforce (remove the var + redeploy)
  only if real visitors read `human`. `NEXT_PUBLIC_TURNSTILE_SITE_KEY` still set in Vercel (unused), remove later.
- **Claim links** (2026-11-21, `/continue/<token>` → `POST /api/stories/claim`): no BotID call of their own; the browser first
  gets a guest session through the BotID-checked route below, and the claim needs a valid HMAC token + 30/h per IP + 10/h per user.
  No new env var (key derived from `SUPABASE_SERVICE_ROLE_KEY`). Needs migration `20261121120000` in prod first.
- **Guest sessions** only via `POST /api/auth/guest-session` (`src/lib/guest-session.ts`, 20 s deadline): BotID, then
  anonymous sign-up with the service role. **Email sign-in** code/link only via `POST /api/auth/email-otp`
  (`EmailSignIn.tsx`): BotID, 10/h per IP + 5/h per recipient (`email_otp_ip`, `email_otp_recipient`), then Supabase `/otp`
  with the service role (link = token_hash → `/api/auth/confirm`, no PKCE). The guest "upgrade" (`updateUser({ email })`),
  `verifyOtp`, Google OAuth stay in the browser (Supabase never captcha-checks those).
- **Supabase CAPTCHA stays ON** (Auth → Attack Protection, Turnstile secret): service-role calls skip it
  (supabase/auth `verifyCaptcha` → `requireAdminCredentials`), and the browser no longer calls `/signup` or `/otp`, so
  no visitor ever needs Cloudflare. Keeping it on blocks anyone minting guests or sending OTPs straight to Supabase with the
  public anon key, around BotID. Turning it off is not needed and would open that hole.
- **Per-IP caps for every guest** (anonymous user; `src/lib/guest-caps.ts`, `rate_limits`, subject
  `rateLimitSubject("guest:<ip>")`, rolling 24 h, no migration): 20 guest sessions, 20 character prepares, 20 AI portraits,
  **8 previews** (refused → story back to draft + the "vuelve mañana" daily-cap screen). Generous because Spanish mobile
  carriers share IPv4 (CGNAT). Accounts keep only the per-user limits. Plus in-memory 20 guest sessions/h per IP.
- Supabase's own per-IP limits see Vercel's IP for these server-side calls (shared by every visitor): anonymous sign-ins
  `rate_limit_anonymous_users` = 300/h (raised 2026-10-27), sign-ins/OTP per IP = Supabase default. We send
  `Sb-Forwarded-For: <visitor ip>` (honoured only if Supabase enables it for the project).
- `DAILY_PREVIEW_CAP` (default 300, 0 = off): global per-UTC-day ceiling on new AI previews; ops alert at 80 % and 100 %
  via `OPS_ALERT_EMAIL`. Removed: `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (delete from Vercel), `src/lib/captcha/turnstile.ts`,
  the `guest_captcha = "unverified"` flag (old flagged guests are now ordinary guests).
- Tests: `e2e/botid.spec.ts` (mocked: BotID headers on the protected calls, no `/signup`/`/otp` from the browser, 403 →
  human-check message; desktop + Instagram iPhone UA).

**Env (Vercel prod):** `ADMIN_EMAILS` (comma-separated; empty = nobody gets into `/admin`).
`CRON_SECRET` also guards `/api/cron/purge-guests` (vercel.json, daily 03:40 UTC) and `/api/cron/upsell-reminders` (daily 08:00 UTC, `?dry_run=1`). Unsubscribe tokens are HMAC-signed with a key derived from `SUPABASE_SERVICE_ROLE_KEY`; commercial emails send `List-Unsubscribe` + `List-Unsubscribe-Post` via Resend headers. Guest-merge cookie
key is derived from `SUPABASE_SERVICE_ROLE_KEY` (no new var).

### Deploy order — accounts/orders/security (2026-09-30)

| Version | File | When |
|---|---|---|
| 20260930130000 | `guest_merge.sql` (`merge_guest_account` RPC, service role only) | before the deploy (additive) |
| 20260930140000 | `order_notifications.sql` (notice email claims, `disputed_at`, `fulfilment_hold_reason`) | before the deploy (code selects them) |
| 20260930150000 | `admin_and_retention.sql` (requeue/reprint columns, `order_status_history`, `admin_audit_log`, `account_erasures`) | before the deploy |
| 20260930155000 | `upsell_offers.sql` (`orders.offer`, `offer_source_order_id`, index user_id+story_id) | before the deploy (checkout writes them) |
| 20260930156000 | `marketing_email.sql` (`orders.marketing_opt_out`, `upsell_reminder_sent_at`, `email_suppressions`) | before the deploy |
| 20260930160000 | `security_hardening.sql` (no browser writes, locked showcase, book-pdfs server-only, orders FKs SET NULL, newsletter/rate_limits closed) | **after** the deploy |
| 20260930170000 | `daily_preview_cap.sql` (atomic per-day counter RPC; code falls back to an approximate count without it) | after the deploy |
| 20260930180000 | `paywall_columns.sql` (revoke client read of `stories.generated_text` / `story_illustrations.prompt_used`; drop owner direct-read storage policy) | **after** the deploy |

## Gelato (print + shipping)

**Env (Vercel prod):** `GELATO_API_KEY`, `GELATO_PRODUCT_UID_HARDCOVER` / `_SOFTCOVER` (glued-left,
170 g silk, matt), `GELATO_FULFILLMENT_MODE=direct` (ships to the customer), `GELATO_WEBHOOK_SECRET`.
No Gelato sandbox: orders are `draft` unless `STRIPE_ENVIRONMENT=live`.

**Webhook:** register in Gelato → Developer → Webhooks
`https://meapica.es/api/webhooks/gelato?secret=<GELATO_WEBHOOK_SECRET>` (Gelato sends no signature
or custom headers) for `order_status_updated` and `order_item_tracking_code_updated`. Gelato retries
a failed delivery only 3×, so the fulfilment cron also reconciles every hour via `GET /v4/orders/{id}`.
Registered with the secret since 2026-10-01 (on `meapica.shop`); moved to the `.es` URL above on 2026-10-23 (see Domains below).
**First real print order 2026-10-09** (gift code, hardcover, Sabadell): Gelato `orderType: order`, files `passed`,
shipped direct to the customer with `package_48_72`, cost 16,56 € (11,76 book + 4,80 shipping), delivery estimate 10-11 days.

**Shipping:** Spain only, península + Baleares; Canarias/Ceuta/Melilla excluded (postcode guard
before print). Standard shipping included in the price; at submit a live quote picks the cheapest
method. Phone collected in Checkout and sent to Gelato for the carrier. Delivery times and Reyes
order cut-offs: `src/lib/shipping.ts` (re-quote before each campaign).

## Ads tracking — Meta (2026-09-30)

Meta Pixel + Conversions API behind an AEPD cookie banner. Off until the env vars exist (Vercel production):
`NEXT_PUBLIC_META_PIXEL_ID` (build-time, redeploy after setting), `META_CAPI_TOKEN`, optional `META_CAPI_TEST_EVENT_CODE`
(Stripe test-mode purchases → Events Manager › Test events). External: Meta Business portfolio, ad account (EUR, Europe/Madrid),
dataset "Meapica web", `meapica.shop` domain verification (DNS TXT). Owner setup + first campaign: `docs/ads/setup-guide.md`.
Code map: `docs/technical-architecture.md` › Ads tracking. TikTok Pixel + Events API: see "Ads tracking — TikTok" below.

## Domains (meapica.es primary since 2026-10-23)

> **Live 2026-10-23 (`4c6cdbc`, promoted by hand):** (Turnstile widget hostnames no longer matter since the BotID switch,
> 2026-10-27.) Vercel: `meapica.es` no redirect,
> `www.meapica.es` and `www.meapica.shop` 308 → `meapica.es`, `meapica.shop` no domain redirect (middleware 308s pages, `/api`
> served). Supabase Site URL `https://meapica.es`. `vercel promote` restored auto-promotion
> (`autoAssignCustomDomains: true`, no `lastRollbackTarget`): pushes to `main` go live again.
> Changing domain redirects: `vercel api /v9/projects/prj_q2l2AcxlyfjXJEMLvirbrinMZbVf/domains/<name> -X PATCH -F redirect=<host|null>
> -F redirectStatusCode=308` (clear the apex redirect first: Vercel refuses chained redirects).

- **Primary: `meapica.es`** (+ `www`), registered at **Hostinger**, DNS there (API token `~/.config/hostinger/token`,
  `PUT https://developers.hostinger.com/api/dns/v1/zones/meapica.es`). Records: `@ A 216.150.1.1` + `216.150.16.1`,
  `www CNAME fc2bc1c75745d993.vercel-dns-017.com.`, Resend (`resend._domainkey` TXT, `send` MX + SPF TXT, `rsend` CNAME,
  root MX `10 receive-euw1.forge.rmta.net.` for inbound), `_dmarc` TXT `p=none`, `google-site-verification=zi6ZAB…` TXT.
  All canonical URLs, sitemap, OG, emails, legal texts, printed books (back cover + QR) use it (`src/lib/product-facts.ts`
  `SITE_URL`, `NEXT_PUBLIC_SITE_URL`).
- **Legacy: `meapica.shop`** (primary 2026-09-30 → 2026-10-23). **Keep renewing it forever:** printed books' QR, sent pitches,
  social bios and pins point to it. **Since 2026-10-23 ~15:00 it is a Vercel domain-level 308 → `meapica.es`, including `/api`**
  (done after Stripe, Resend inbound and Gelato webhooks moved to `.es`), so `src/middleware.ts` no longer comes into play for
  `.shop`. `www.meapica.shop` = Vercel 308 → `meapica.es`.
- **Legacy: `meapica.com`** stays attached and redirects too, but its DNS (Spaceship) is no longer ours: nothing may depend on it.
- **Host canonicalization:** `src/middleware.ts` 308-redirects `www.meapica.es`, `meapica.shop`, `www.meapica.shop`, `meapica.com`,
  `www.meapica.com` to `https://meapica.es` + same path/query (explicit list: localhost and `*.vercel.app` untouched).
  `/api/*` is never redirected (a webhook on an alias host must not get a 308); files outside the matcher (sitemap.xml,
  robots.txt, images) are still served on the aliases. Vercel domain redirects: `www.meapica.es` → `meapica.es`.
  next-intl's `Link` hreflang header is off (`alternateLinks: false`); hreflang lives in each page's `<link rel="alternate">`.
- **Supabase Auth:** Site URL `https://meapica.es`; allow-list .es, www.es, .shop, www.shop, .com, www.com, localhost:3013
  (Management API with `SUPABASE_PAT` from `.env.local`). SMTP sender `pedidos@meapica.es` via smtp.resend.com.
- **Email:** Resend domain `meapica.es` (id `28782f60-3f1a-4ec4-a80c-1977c165d5b5`, eu-west-1, Atalaya Resend account, sending +
  receiving) verified 2026-10-23. Prod `RESEND_API_KEY` = sending-only key scoped to it (`meapica-es-prod-sending`, file
  `~/.config/resend/meapica-es-sending`), `EMAIL_FROM=Meapica <pedidos@meapica.es>`, `EMAIL_REPLY_TO=admin@casmar.tech`.
  Inbound `*@meapica.es` → same Resend `email.received` webhook → forwarded to admin@casmar.tech from `hola@meapica.es`.
  Old domain `meapica.shop` (id `ac086507-…`) stays verified so `*@meapica.shop` keeps receiving.
  Admin key for domain management: `~/.config/resend/meapica`.
- **Webhooks (2026-10-23):** Stripe LIVE `we_1UKekqAyKcfLUpfGWsbB0sRn` and TEST `we_1UKdD8BD04FISl5urkd8gXlZ` (was on
  meapica.com) → `https://meapica.es/api/webhooks/stripe`. Resend inbound webhook `11260e42…` →
  `https://meapica.es/api/webhooks/resend-inbound` (test email OK). Gelato → `https://meapica.es/api/webhooks/gelato?secret=…`
  (changed by hand in the dashboard by the owner, 2026-10-23). Nothing depends on `meapica.shop/api` any more.
- **Meta domain verification:** meapica.com, meapica.shop and **meapica.es** (id `1695418718593985`, verified 2026-10-23 via DNS
  TXT `@ facebook-domain-verification=q6dniltnd7ciydmcu9e6ehkjgo7qsq` at Hostinger) all Verified in business `1636233548120737`.
  The two meta tags in `RootDocument.tsx` are the .com/.shop codes (the .es one is DNS-only).
- **Gmail "Send mail as" (2026-10-23):** `Xavi de Meapica <hola@meapica.es>` added and confirmed in admin@casmar.tech (alias,
  smtp.resend.com:465 SSL, user `resend`, password = `~/.config/resend/meapica-es-sending`). `hola@meapica.shop` kept.
- **Bing DNS verification:** CNAME `410a995a7b95552813a6359ec6817435.meapica.es` → `verify.bing.com.` (Hostinger, 2026-10-23).
- **Social profile links (2026-10-23):** Facebook page website `http://meapica.com/` → `https://meapica.es/` (Business Suite ›
  Edit Page; the Graph token lacks `pages_manage_metadata`). Instagram @meapica_books website still `meapica.shop/es` (web says
  links are editable only in the mobile app; the bio text has no URL). TikTok: headless refused. Pinterest (dropped): website field
  locked to the claimed `meapica.shop`. All old links 308 to `meapica.es`.

## Ads tracking — TikTok (2026-10-01)

TikTok Ads account (advertiser id 7691596144782180404, under review 2026-10-01) + pixel `DAV0N7JC77U88MSOEFPG` behind the same
consent banner. Env (Vercel production): `NEXT_PUBLIC_TIKTOK_PIXEL_ID` (build-time), `TIKTOK_EVENTS_TOKEN` (Events Manager › pixel ›
Settings › Generate access token; token file `~/.config/meapica/tiktok_events_token`), optional `TIKTOK_TEST_EVENT_CODE`.
Status 2026-10-01: Events API token set in prod (test event accepted, code 0). Plan: 3-day paid test (~20 €/day ad group) created in the Ads Manager UI (the campaign API needs an approved developer app).
Re-checked 2026-11-18: pixel config (`events.js?sdkid=DAV0N7JC77U88MSOEFPG`) = name "Meapica", advertiser `7691596144782180404`;
prod loads the pixel only with ads consent (none / analytics-only → no TikTok request), sends Pageview on load and on client
navigations (the pixel's own HistoryObserver); token still valid (test event code 0; a bad token answers 40105); paid Stripe
sessions carry `ads_consent=1` + `_ttp` → webhook Purchase. Headless: `ads.tiktok.com` and `business.tiktok.com/manage/*` now
both answer 403 (Events Manager not reachable from Claude).
**Child data:** the pixel's server-side config has AutoClick/AutoConfig ON, which posts the clicked button's text to
`/api/v2/pixel/act` ("Crear el libro de Zoraida"). No documented code switch exists: turn off automatic event setup / automatic
click capture in Events Manager › pixel › Settings (owner). Our URLs never carry the name since 2026-11-18 (hand-off in memory,
`HeroNameStore.ts`; trackers held on a hard load of `/create?name=`, `Tracking.tsx`). Check: `e2e/tracking-consent.spec.ts`.

## Search & analytics measurement (2026-10-01)

- **Google Search Console:** Domain properties `sc-domain:meapica.es` (primary, verified 2026-10-23 via Site Verification API +
  DNS TXT, owner admin@casmar.tech) and `sc-domain:meapica.shop` (legacy, TXT `TCFgqmj9…`). 2026-10-23: sitemap
  `https://meapica.es/sitemap.xml` submitted (API) and **Change of address** .shop → .es confirmed (Settings › Change of address,
  validation passed; "Este sitio web se está trasladando", start 23-10-2026). Keep both properties and the 308s for 180+ days.
  meapica.com has no GSC property (its DNS isn't ours).
- **GA4:** property `556936860` "Meapica" (account 384452227, Europe/Madrid, EUR, 14-month retention), web stream `15937070228`,
  measurement ID `G-R4KZQ2ZYQ2`. Key events: `purchase`, `begin_checkout`. Browser gtag loads only after cookie consent (same banner
  as the pixels), Consent Mode v2 default denied → update granted, revoked on withdrawal. Events: view_item, add_to_cart,
  begin_checkout, generate_lead, purchase (via `trackEvent()`). Server purchase: GA4 Measurement Protocol (EU endpoint
  `region1.google-analytics.com/mp/collect`) from the Stripe webhook, only with consent + `_ga` client id + live mode;
  dedup with the browser purchase via `transaction_id = purchase_<checkout session id>`. Check: `npx tsx scripts/check-ga4-mp.mts`.
  **Revenue 0 € in GA4 (diagnosed 2026-11-10):** the 9 `purchase` events recorded until then are, one to one by
  `transaction_id`, the nine 0 € live orders paid with gift / creator codes (value 0 was correct); the only paid live order
  (2026-11-03, 34,90 €) was made without analytics consent, so by design nothing was sent. Since `955ab08` (prod 2026-11-09) a
  0 € order is a `gift_redeem`, not a `purchase`. Since 2026-11-10 the browser `purchase` also gives its item a unit `price`
  (`toGa4Params`, value = Σ price × quantity as the GA4 spec asks; item revenue was 0 without it) and a conversion fires once per
  page URL: after the first consented send `trackEvent()` adds `?ev=<event id>` to the URL (`history.replaceState`, nothing stored
  on the device), so a reload or a restored tab does not send it again. GA4 revenue only ever covers buyers who accepted
  analytics cookies: for totals use the orders table / Stripe.
- **Env (Vercel production):** `NEXT_PUBLIC_GA4_ID` (build-time; unset = GA4 off), `GA4_API_SECRET` (MP secret "stripe-webhook",
  copy at `~/.config/meapica/ga4_api_secret`).
- **PostHog (2026-10-02):** EU cloud, project `291845` "Meapica" (Europe/Madrid), https://eu.posthog.com/project/291845. Product
  analytics + session replay, loaded only after the same cookie consent (`src/lib/tracking/posthog.ts`, started/stopped by
  `Tracking.tsx`). Ingestion through our own proxy `/ingest/*` → `eu.i.posthog.com` / `eu-assets.i.posthog.com` (rewrites in
  `next.config.ts`, `/ingest` excluded from the middleware matcher; `skipTrailingSlashRedirect` is on, so the middleware does
  the `/x/` → `/x` 308 itself). Events: autocapture, `$pageview` on history change, `create_step` {step 1-6, step_name} (since 2026-10-27 sent by `CreationHeader`, once per step per page load; before, step 1-3 of `/create` on every change) and
  every `trackEvent()` name (ViewContent, AddToCart, InitiateCheckout, Purchase, Lead, ToolDownload, and since 2026-10-03
  `generation_start` {retry} / `preview_ready` {seconds} from `/create/<id>/generate`, also sent to GA4 under the same names and to
  Meta as custom events). Privacy: on
  `/create|dashboard|profile|checkout|preview|auth` replay masks all text, text attributes and inputs and autocapture drops
  element text; signed/blob/data images are blocked; `/preview/<token>` sends nothing. Withdrawal: opt-out, persistence off,
  every `ph_*` cookie/storage key deleted. Headless browsers are dropped as bots (test with real Chrome). Project settings:
  replay on, console logs off, network timings off (request URLs carry signed image links), min duration 2 s. Env: `NEXT_PUBLIC_POSTHOG_KEY` (phc_…, build-time; unset = PostHog off).
  Personal API key (phx_, owner's) for the PostHog API is not stored in the repo.
- **Vercel Web Analytics (2026-10-27, local, not deployed yet):** cookieless page views + funnel events for every visitor,
  loaded regardless of the cookie choice (`<VercelAnalytics />` in `[locale]/layout.tsx` → `@vercel/analytics/next`, pinned
  2.0.1). Why no consent: nothing is stored on or read from the device for it (Vercel counts visitors with a hash of the request,
  discarded after 24 h; its script only writes localStorage `__va_attribution` if `identify()` / `enableCookie` is called, and
  we call neither; verified headless: no cookie, no storage key from it). Enabled on project kids-book since 2026-02-26
  (`webAnalytics.enabledAt`), but no events before this change (the package wasn't installed). Privacy (`beforeSend` in
  `src/lib/tracking/vercel-analytics.ts`, check `npx tsx src/lib/tracking/vercel-analytics.check.mts`): URLs keep only
  `utm_source` / `utm_campaign` / `utm_content`, story UUIDs → `[id]`, `/r/<code>` → `[code]`, `/preview/<token>` and
  `/gift-voucher/card/<token>` send nothing. Events (2 properties max on Pro: `source` + one): `landing_view` {page},
  `cta_click` {placement hero|sticky|ad_hero|ad_final}, `create_step` {step 1-6}, `photo_uploaded`, `preview_requested` {retry} (= our
  `generation_start`), `preview_shown` (= `preview_ready`), `checkout_started` {format} (= `InitiateCheckout`), and since
  2026-11-09 `pay_click` / `pay_blocked_consent` {placement}. `source` =
  `meta` when the landing URL has `utm_source=meta` or Zernio's `zrn`, else `other` (`funnelSource()` in `attribution.ts`; JS
  memory for the page load, no sessionStorage, same LSSI reasoning as the story attribution: a full reload or new tab
  restarts it). All of it goes through the existing `trackEvent()` (consent.ts), which also forwards to PostHog with consent;
  the four new names are never sent to the ad pixels. Cost: Pro bills $0.03 per 1K events (page views + custom events), from
  the Pro monthly usage credit; no included events. UTM panels in the dashboard need Web Analytics Plus ($10/month); not
  bought: `source` + the kept UTMs in the URL cover the Meta question. Read-out: `node scripts/vercel-funnel.mjs [--days N |
  --since/--until] [--json]` (meta vs other per step, via `vercel api` /v1/query/web-analytics/events/aggregate, production
  only) or the dashboard https://vercel.com/xevi10hs-projects/kids-book/analytics › Events. Local dev only logs to the console
  (debug script, nothing sent); Vercel's script ignores headless browsers (`navigator.webdriver`).
- **cana:** project key `meapica` in `~/.config/casmar-analytics/sites.json`, GSC site `sc-domain:meapica.es` since 2026-10-23
  (`cana gsc …` / `cana ga4 …` from this repo).
- **en / fr temporarily `noindex, follow` (2026-11-10, owner decision; revert January 2027):** one switch,
  `NOINDEX_LOCALES` in `src/lib/seo-index.ts` (`["en", "fr"]`; revert = `[]`). It drives the robots meta of every page of
  those locales (locale layout), the hreflang of every page (`hreflangAlternates()` / `isIndexableLocale()`: es, ca and
  x-default only) and the sitemap (`INDEXABLE_LOCALES`). Pages still work for visitors. Rule that keeps it working: an
  indexable page must not set its own `robots` metadata (Next merges metadata shallowly, a page-level `robots` replaces the
  layout's); `/legal` no longer does.
- **IndexNow:** key file `public/2ecdea1c8139eed8afa1e608880f24f7.txt`; after a deploy run `node scripts/indexnow-ping.mjs`
  (pings api.indexnow.org with every sitemap URL; `--dry-run` to count). Bing recognises it (IndexNow page: 90 URLs, source Self, 2026-10-09).
- **Bing Webmaster Tools (2026-10-19):** `meapica.shop/` is verified in the shared Casmar Bing account (with atalaya.watch, constrack.pro,
  licita-ia.com…), signed in with Google. Sitemap `https://meapica.shop/sitemap.xml` submitted 2026-10-19 (Processing). Headless access:
  `pw-session.mjs run bing-webmaster <script>` (browser-session service `bing-webmaster`, profile `google`; the sign-in dialog is shadow
  DOM, click "Google" by coordinates). Direct pages: `/webmasters/{sitemaps,indexnow}?siteUrl=https://meapica.shop/`.
  **2026-10-23:** `https://meapica.es/` added and verified (DNS CNAME, see Domains), sitemap `https://meapica.es/sitemap.xml`
  submitted (Processing). Bing's current UI has no Site Move tool: the 308s + IndexNow (94 URLs pinged on .es, 202) carry the move.
- **GSC "Request indexing" (no API):** headless via browser-session (`google-search-console`, ~10 URLs/day); check status first with the
  URL Inspection API (cana service account). 2026-10-19: 10 requested (`/es/about`, `/ca/about`, `/ca/gifts/christmas`, `/ca/gifts`,
  `/{es,ca}/christmas-delivery`, `/es/gift-voucher`, `/es/blog/three-kings-gift-ideas`, `/es/personalized-books/in-catalan`, `/es/themes`);
  sitemap resubmitted. Already indexed then: three-kings (es/ca), es/christmas, tio-de-nadal, in-catalan (+by-age), es/gifts, examples,
  personalized-books (es/ca). Still unknown to Google (next batches): ca/themes + theme pages, ca/gift-voucher, tools, ca/compare, blog posts,
  ca/gifts/{birthday,sant-jordi,first-birthday}, es/gifts/{baptism,end-of-school,name-day,graduation,sant-jordi}, 5 example stories, es/legal.
- **Weekly SEO report (2026-10-02):** `scripts/seo-weekly-report.mjs` emails a short Spanish HTML report to admin@casmar.tech
  every **Monday 09:00 Europe/Madrid**: GSC clicks/impressions/CTR/position, top 5 queries + pages, sitemap status and per-URL
  index status (URL Inspection API over every sitemap URL), GA4 users/sessions/organic sessions/key events (purchase,
  begin_checkout, generate_lead, tool_download), flags (drops >30 %, new queries, non-indexed URLs) and 3 recommended actions.
  Window: 7 days ending 3 days ago (GSC final data lags) vs the 7 days before. Auth: the cana Service Account + DWD
  (`~/.config/casmar-analytics/sa-key.json`, project from `sites.json`) for GSC/GA4 and for Gmail (sends as admin@casmar.tech
  through `gws` with `GOOGLE_WORKSPACE_CLI_TOKEN`, so no gws profile/OAuth dependency). No npm deps.
  Manual: `node scripts/seo-weekly-report.mjs --dry-run` (prints HTML), `--no-inspect` (skip URL Inspection, faster),
  `--to <addr>`, `--subject-prefix "[TEST]"`. A full run takes ~2-3 min (URL Inspection).
  Schedule: launchd agent `~/Library/LaunchAgents/com.casmar.meapica-seo-weekly.plist` (label `com.casmar.meapica-seo-weekly`,
  absolute node path from nvm v22.22.2: update the plist if node is upgraded), log `~/Library/Logs/meapica-seo-weekly.log`.
  Runs only on the owner's laptop: a run missed while asleep fires at next wake; if the Mac is powered off at 09:00 that week is skipped.
  Run now: `launchctl kickstart gui/$(id -u)/com.casmar.meapica-seo-weekly`.
  Disable: `launchctl bootout gui/$(id -u)/com.casmar.meapica-seo-weekly` (and delete the plist to make it permanent;
  re-enable with `launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.casmar.meapica-seo-weekly.plist`).

## Paid-ad landings `/es/l/{slug}` (2026-10-28, live)

- **Photo claims follow the flag (2026-11-07, 80071cb):** step 1 of `AD_LANDING_COPY.steps` offers «o sube una foto» only
  while `isPhotoUploadEnabled()`. The Meta ad «Una foto suya…» is not code: edit or pause it while the flag is off.

- **Route:** `src/app/[locale]/l/[slug]/page.tsx`, one template; variants in `src/lib/ad-landing.ts` (`soy-yo`, `la-cueva`, `noa`).
  Spanish only: `generateStaticParams` returns es × slugs and `dynamicParams = false`, so `/ca|en|fr/l/*` and unknown slugs are 404.
  SSG (ISR 1 h like the rest of `[locale]`). `noindex, follow`, no canonical, not in `sitemap.ts` (not blocked in robots, so
  the noindex is read). Images: the ad's start frame cropped to the design box (`public/images/ads/{slug}/scene.webp`, served
  through next/image avif/webp) + the real showcase cover art (`cover.webp`, 480², title drawn by `CoverFace`).
- **Reused:** HeroNameStore (name shared with `MobileStickyCta`, which takes a `label`), hero messages (price, "Envío gratis",
  preview line), `useDeliveryLine`, `buttonClass`, `Footer`, cookie banner. Meta ads must link to
  `https://meapica.es/es/l/{slug}?utm_source=meta&...` (ads have to be recreated to change the link).
- **Attribution:** `carriedParams()` (attribution.ts) keeps `utm_*` + `zrn` on every `/create` entry link (Hero, FinalCta,
  sticky, BookCta, ad CTAs) and the `/create` prefill URL clean-up keeps them, so a reload of `/create` still reads
  `utm_source=meta`. `landing_view` fires with `page=/es/l/{slug}` (verified headless 2026-10-28).

## Social (organic posts through Zernio, 2026-10-04)

- **Accounts:** Instagram `@meapica_libros` (renamed from `@meapica_books`, seen 2026-10-25; `zernio.mjs` matches it by account id), TikTok `@meapica_books`, Facebook page "Meapica", YouTube channel + Pinterest `meapica` (connected 2026-10-04;
  videos go to YouTube as Shorts, every post goes to Pinterest as a pin linking to the site, on the default board
  "Cuentos personalizados para niños"), all in Zernio (`https://zernio.com/api/v1`,
  OpenAPI at `https://zernio.com/openapi.json`). Key: `ZERNIO_API_KEY` or `~/.config/zernio/api_key`. Shared helpers: `scripts/social/zernio.mjs`.
- **One post = one folder:** `docs/social/posts/<YYYY-MM-DD>/post.json` + its media. Fields: `id`, `time` (Europe/Madrid), `lang`, `title` (YouTube + Pinterest), `madeForKids` (videos, YouTube COPPA flag: true for stories a child watches),
  `media[]` (`file`, `type`, `alt` for images), `ig`, `fb` (same caption with the UTM link instead of "link en la bio"), `tiktok`,
  `tiktokTitle` (image posts), `coverMs`, `aiVideo` (dramatised people: platform disclosure), `platforms` (optional list, e.g. `["instagram","facebook","tiktok"]`; default every connected account. Since 2026-10-19 posts leave out YouTube (21 views from 12 Shorts) and Pinterest (spam block on the domain)).
- **Runner:** `node scripts/social/schedule.mjs` (dry run: checks every upcoming post and prints the plan) / `--schedule` (uploads the media
  and creates the scheduled posts; Zernio publishes at `time`). Idempotent: a post already in Zernio for that day with the same caption is
  skipped. Only the next 6 days are scheduled (Zernio media uploads expire after 7), so it has to run at least every few days; a time already
  past today is published at once. `--days=N` (owner's Mac only, up to 31) schedules N days ahead: media of posts more than 6 days out is uploaded to the public Supabase bucket `showcase` under `social/<date>/` (permanent URL, needs `SUPABASE_SERVICE_ROLE_KEY` from `.env.local`) instead of Zernio's temp storage. Local checks block a post with a price lacking "IVA incluido / IVA inclòs", "IA", an em-dash, a TikTok caption asking to comment CUENTO/CONTE (the DM automation is Instagram and Facebook only), missing alt
  text or media. It warns when fewer than 3 days of content are left. Not scheduled yet (no launchd job): owner decision pending.
- **Renderers** (real example books, pages rasterised from `/api/showcase/{id}/pdf`; need `pdftoppm` + `ffmpeg`; `.build/` is git-ignored):
  `node scripts/social/render-book-carousel.mjs <dir>/carousel.json` (1080×1350 slides: book pages, idea cards) and
  `node scripts/social/render-video.mjs <dir>/video.json` (1080×1920: full-screen art with slow zoom or pan, narrator, burned-in
  captions timed from the voice, music bed; the brand shows only at the end: `"outro": true` appends the animated logo `docs/social/brand/outro.mp4`, built by
  the HyperFrames project `videos/outro-libro/` (3.6 s, chosen by the owner 2026-10-04: the spine of the book "M" stands up, its two pages swing open, the loose leaves flick out and the name flows out of the open book with a warm light; sting mixed from the bundled Pixabay SFX in `assets/sting.wav`; the music bed ends before it). Other candidates kept for reference: `videos/outro-pluma/` (the name written with a pen), `videos/outro-acuarela/` (watercolour wash) and `videos/meapica-outro/` (line then ink). Rebuild: `cd videos/outro-libro && npx hyperframes render . -q high -o renders/video.mp4`, then re-encode to `docs/social/brand/outro.mp4` at 30 fps H.264 + AAC 44.1 kHz stereo (the format `render-video.mjs` concatenates), or `brand: true` puts a `meapica.es` pill on the last beat of short loops). `outroSay` is spoken 0.3 s into the outro; when the line is longer than the outro clip, the clip's last frame is held until the line ends + 0.6 s (before 2026-10-23 the line was cut, so the address was never heard).
- **Storyboard and code-drawn videos (2026-10-07):** `render-video.mjs <video.json> --storyboard` writes `storyboard.jpg` (first frame of every beat with its title and line, no narration, about 40 s) to review before a full render. Formats that are pure motion graphics are HyperFrames projects under `videos/` (first one: `videos/name-reveal/`, "Escribe su nombre", `npx hyperframes check | snapshot | render` inside the folder); their MP4 is copied next to the post's `post.json`.
- **Closings and photo scenes (2026-10-07):** `"outro": "short"` in `video.json` appends the compact corporate closing `docs/social/brand/closing-short-<lang>.mp4` (HyperFrames project `videos/closing-short/`, one render per language by changing `LANG`); `"outro": true` still appends the logo outro. Scenes with people: start photos from `fal-ai/flux-2/edit` (`FAL_KEY`, real cover or spread as reference) animated with `SCENE_STYLE=photo node scripts/social/animate-scene.mjs` (Higgsfield, about $0.55 per 5 s clip).
- **Learning loop (2026-10-08):** `node scripts/social/learn.mjs` joins every post in `docs/social/posts/` (its `strategy` and `people` from `post.json`, voice and length from its video) with Zernio analytics and writes `docs/social/scoreboard.md`; run it before creating posts. `schedule.mjs` refuses a post without `strategy`.
- **Narrator:** ElevenLabs `eleven_v4`, one fixed voice (`VOICE_ID` in `render-video.mjs`, "María Díaz") for Spanish and Catalan;
  `ELEVENLABS_API_KEY` in `.env.local`. Lines are cached in `docs/social/.tts-cache/` (git-ignored), so a re-render costs nothing.
  Candidate samples: `docs/social/audio/voice-samples/`. **Music:** `docs/social/audio/*.mp3` (Pixabay Content License, see `CREDITS.md`).
- **Content rules and weekly formats:** `docs/social/playbook.md`. Marketing skills in `.claude/skills/` (see the playbook).
  Page numbers differ per book and per locale: check the PDF before picking pages.
- **Where it runs (2026-10-04):** content is generated on the owner's Mac (Claude session) and pushed to `main`. Two Claude cloud routines
  exist in the environment "Default" (https://claude.ai/code/routines): **"Meapica · publicar posts del día"** (`trig_01JFk1tnPtn6BR8nxieyRdkA`,
  daily 07:00 UTC, runs `schedule.mjs --schedule`, push notification on failure or when under 3 days of content remain) and
  **"Meapica · revisar comentarios y mensajes"** (`trig_01HmZCvtGrXGpGZhL9v7ZnL4`, hourly 06-20 UTC, read-only `inbox.mjs`; since 2026-10-12 a filter
  inside the routine prompt pushes each comment or message once, in the run after the clock hour it arrived in, and the 06:00 UTC run pushes
  a daily summary of everything still waiting. A message stays "waiting" until it is answered through Zernio or marked read there with
  `POST /inbox/conversations/{id}/read`: reading it in the Instagram app does not clear it). Both work since 2026-10-06: the owner added `ZERNIO_API_KEY` to the environment variables and opened the network to
  the Zernio hosts; verified with a manual run of each (exit 0). Post media must be in git for the cloud to upload it: `.gitignore` ignores
  `*.png` except `docs/social/posts/**/*.png`. Still missing for generating content in the cloud: `ELEVENLABS_API_KEY`, its host, and GitHub
  push access (Claude GitHub App not installed on the repo).
- **Moving scenes (2026-10-04, owner's choice):** each video mixes paid and free motion, joined with 0.35 s dissolves.
  Paid: `node scripts/social/animate-scene.mjs <out.mp4> "<prompt>" <start> [<end>]` (MiniMax H3 image-to-video through the Higgsfield API,
  key in `~/.config/higgsfield/credentials`; billed in dollars from a prepaid balance on the API console open.higgsfield.ai, about $0.55 per 5 s clip (estimated from the console's daily spend on 7 and 8 Oct 2026: 13 clips, about $7.2); balance $97.45 on 2026-10-08, read with the `browser-session` service `higgsfield-api`; with an `<end>` frame it renders a scene-to-scene transition).
  Used for the opening scene, the changes of place the story tells and the most magical moment (2 to 5 clips per video).
  Free: `scripts/social/render-ambient.mjs` (HyperFrames: character cut out with a local model, depth drift, light, particles),
  applied automatically by `render-video.mjs` to still beats when `video.json` has `"ambient": "forest|sea|night|day"`.
  In `video.json`: `img.video` = a clip in `clips/` (git-ignored, only the final `video.mp4` is committed), `full: true` plays a
  transition to its last frame, `ambientMode: "out"` on the beat before a transition, `titleTop` moves the hook label off a face.
  Zernio cannot delete Instagram or TikTok posts; replacing a published video means deleting those by hand.
- **Overlay text kerning (2026-10-26):** `render-video.mjs` renders titles and captions with `font-kerning: none`: Fredoka's "IV" kerning made "IVA" read as "MA" in every earlier video with a price.
- **Video encode:** H.264 CRF 25 (about 12 MB per minute). Page art is cut 9 % from the bottom (page-number badge) and the slow zoom runs
  on a 4x oversampled frame so it does not tremble.
- **Keyword → private message (2026-10-06):** `node scripts/social/setup-automations.mjs [--create]`. Four Zernio comment automations,
  account-wide on Instagram and Facebook: commenting or messaging `CUENTO` (ES) or `CONTE` (CA) sends a DM with a tracked button to the
  site and a short public reply. Captions of Instagram and Facebook posts end with the call to comment the keyword. Stats (triggered,
  delivered, link clicks) come back from the same script. Not available on TikTok, YouTube or Pinterest.
  **All four PAUSED since 2026-10-27 (owner):** with `typoTolerance: true` the word "cuenta" matched CUENTO, so insults on the
  ads ("basura de cuenta IA") got a link DM and a public "¡Enviado! Mira tus mensajes privados.". The script now creates them
  with `typoTolerance: false`. Comments are answered by hand with owner-approved text (`reply.mjs`).
- **Ads:** Meta ad account "Meapica Ads" (`act_2479938985822992`) is connected in Zernio and active, with a
  card on file (MasterCard ···· 4880, seen in Billing hub 2026-10-26) and a 300 €/month spending limit. Graph returns no
  `funding_source` and Zernio says billingStatus `missing` even so: check Billing hub, not those fields.
- **First Meta campaign (ACTIVE since 2026-10-26, owner's OK):** campaign `mpc_meta_reyes_es_q4-26` (`120252257123880661`),
  OUTCOME_TRAFFIC, CBO 6 €/day, lowest cost; ad set ends 2026-11-09 23:59 (about 84 € at most). Ad set `mpc_meta_reyes_es_q4-26_as_broad-25-55` (`120252257133430661`):
  LANDING_PAGE_VIEWS, Advantage+ audience (age_min 25 hard, age_range 25-55 suggestion), Spain minus Canarias, Ceuta, Melilla
  (we do not ship there), Spanish locales, Advantage+ placements, DSA beneficiary/payor "Meapica". Ads (LEARN_MORE, IG
  @meapica_libros + FB page, link `/es` with `utm_source=meta&utm_medium=paid&utm_campaign=reyes_q4-26&utm_content=<post date>`).
  Plan (owner 2026-10-26): non-seasonal warm-up now, Reyes from ~15 Nov. Warm-up ads ACTIVE since 2026-10-28 (owner's OK),
  each pointing at its own landing `/es/l/<slug>` with `utm_content=<old utm_content>-lp`: `120252294157130661`
  `..._ad_2026-10-27_soy-yo-martin-lp` (→ `/es/l/soy-yo`), `120252294160180661` `..._ad_2026-10-27_la-cueva-v2-lp`
  (→ `/es/l/la-cueva`) and `120252294170190661` `..._ad_2026-11-01_llave-de-flor-lp` (→ `/es/l/noa`). Same video, thumbnail,
  copy and identity as the `/es` versions they replace, which are PAUSED: `120252277927030661` `..._soy-yo-martin` (Martín and
  his dad), `120252277969570661` `..._la-cueva-v2` (neutral "tu peque" copy: the video ends with a girl; v1 `120252277938110661`
  said "tu hijo", also PAUSED) and `120252257290520661` `..._llave-de-flor` (Noa bedtime video). Media: Zernio `video.url` +
  `thumbnailUrl` in `showcase/social/ads/2026-10-27-<slug>(.mp4|-thumb.jpg)` (the `-lp` ads reuse the Meta video ids), AI disclosure OPT_IN.
  Least-AI slate, created PAUSED 2026-10-27 (owner's OK «súbelos en pausa») with `node scripts/ads/upload-slate.mjs`
  (ids in `docs/ads/slate-2026-10.ids.json`, AI disclosure OPT_IN, copy ends «Escena recreada con IA»): `120252283649270661`
  `..._soy-yo-real`, `120252283663430661` `..._la-abuela`, `120252283689660661` `..._ya-en-casa`, `120252283730690661`
  `..._lo-reconoces`. Switching them on is the owner's call.
  PAUSED 2026-10-27 (Leo versions): `120252257279350661` `..._ad_2026-10-28_no-otro-juguete` (dinosaur) and
  `120252275455070661` `..._ad_2026-10-27_soy-yo` (old Leo «¡Soy yo!», `showcase/social/ads/2026-10-27-soy-yo.mp4`). Held back: `120252257165130661`
  `..._ad_2026-11-14_reyes-deadline_from-11-15` (switch on around 15 Nov). The first seasonal dinosaur ad (`120252257169270661`) was
  deleted (Zernio's ad list may still show it until it resyncs). Traffic, not Sales: the pixel saw only 11 InitiateCheckout / 24 AddToCart in 28 days, too few to learn on this budget.
  **Gotcha:** our app "Meapica Ads API" is in development mode, so Graph refuses to create creatives (`object_story_spec` →
  subcode 1885183). Campaign and ad set were created with Graph v26.0; the ads through Zernio `POST /v1/ads/create` with
  `adSetId` + `video: {id}` (Zernio adds `url_tags` `zrn={{ad.id}}` and opts out of every Advantage+ creative enhancement).
  No API field for AI-content disclosure was found; the copy says "Escena recreada". To go live: add a card, then set campaign,
  ad set and the two warm-up ads to ACTIVE (and an end date 14 days out); around 15 Nov turn on the Reyes ad.
- **Q4 promotions on Meta (created PAUSED 2026-10-26, nothing spent):** five campaigns, one per promotion, each ABO
  (`is_adset_budget_sharing_enabled: false`) with two ad sets at 5 €/day (hook A / hook B, identical targeting copied from
  `120252257133430661`, `LANDING_PAGE_VIEWS`) scheduled to the promotion window, one ad each through Zernio (pixel
  `1830635711690297` in `tracking_specs`, AI disclosure on, 9:16 default + 4:5 pinned to the feeds). Campaigns:
  `mpc_meta_pack-reyes_es_q4-26` (`120252263165940661`, until 22 Nov), `mpc_meta_black-friday_es_q4-26` (`120252263170800661`,
  23-30 Nov), `mpc_meta_paje-real_es_q4-26` (`120252263175190661`, 1-22 Dec), `mpc_meta_ultima-llamada_es_q4-26`
  (`120252263180340661`, 15-22 Dec), `mpc_meta_pdf-regalo_es_q4-26` (`120252263184250661`, 23 Dec-5 Jan). Ad set and ad ids,
  copy, hypotheses, read-out rule and activation checklist: `docs/ads/promotions-q4-2026.md`; ids also in
  `docs/ads/promotions-q4-2026.ids.json`. Script: `scripts/ads/promos-q4.mjs structure|ads|verify` (Graph v26 for campaigns
  and ad sets, Zernio `POST /v1/ads/create` attach shape for ads). Creatives: `docs/ads/creatives/promos/` (git-ignored,
  rebuilt from `make-configs.py` + `scripts/social/render-video.mjs`). To go live: raise the 300 €/month spending limit
  (Nov + Dec need about 350 € and 390 € with the warm-up), deploy Pack Reyes and the `reyes` world, then set campaign, ad
  sets and ads to ACTIVE; the schedule starts and stops each one. Zernio now exposes `aiDisclosure` (Meta's "AI-generated
  media" self-disclosure); the warm-up ads were created without it.
- **TikTok Ads through Zernio (checked 2026-10-08):** the ad account is connected as a `tiktokads` account (Zernio id
  `6abe76003d9fcab2182a1c5a`, advertiser `7691596144782180404`, Business Center `7691596115342442502`, identity "Meapica").
  `GET /v1/ads/accounts?accountId=…` returns status and balances: cash 0, grant 0, no campaigns. Billing info
  submitted 2026-10-08 (VAT ES41649433K, Carrer Aribau 140 5º, 08036 Barcelona, Catalonia): Business Center now shows the ad
  account as "Approved"; what is missing is payments step 2 (add balance or a payment method, owner). The Business Center itself
  is "Unverified", which does not block ads. Headless: `ads.tiktok.com` answers 403, `business.tiktok.com/manage/*` works.
- **First TikTok paid test (live since 2026-10-08):** campaign `mpc_tiktok_traffic_es_q4-26` (TikTok campaign `1878487066110225`,
  ad group `1878487067234561`, ad `1878487071246434`, Zernio ad `6ac795af07c676baefcfd13b`), created with `POST /v1/ads/create`:
  goal traffic, 20 €/day (TikTok's minimum) until 2026-10-11, Spain 25-44 Spanish, video `noa-short-9x16-es.mp4`, landing `/es`
  with the TikTok UTM template. Real cap = the 10 € prepaid balance (auto recharge off). Identity must be `BC_AUTH_TT`
  (@meapica_books linked in Business Center): TikTok rejects `CUSTOMIZED_USER`. The AI-content label cannot be set through
  Zernio. Pause: `PUT /v1/ads/campaigns/1878487066110225/status` `{ "status": "paused", "platform": "tiktok" }`.
- **Second TikTok ad, free Reyes letter (created PAUSED 2026-10-10, nothing spent):** campaign `mpc_tiktok_traffic_es_reyes-letter_q4-26`
  (TikTok campaign `1878680561364114`, ad group `1878680561379394`, ad `1878680564590785`, Zernio ad `6aca6682c4957532f2c07385`):
  goal traffic, 20 €/day, Spain 25-44 Spanish, identity `BC_AUTH_TT` (`identityId` from `GET /v1/ads/tiktok-identities`), video
  `docs/ads/creatives/reyes-letter/reyes-letter-9x16-es.mp4` (14.8 s, real recording of the tool; folder is git-ignored, rebuild steps
  in its `video.json` and `src/`), landing `/es/tools/letter-to-the-three-kings` with the TikTok UTM template, no end date.
  TikTok review: approved. Created with `status: "PAUSED"` on `POST /v1/ads/create`. It cannot deliver until the owner adds balance
  (cash 0); the real cap is that prepaid balance. Start: `PUT /v1/ads/campaigns/1878680561364114/status`
  `{ "status": "active", "platform": "tiktok" }`. The first campaign (`1878487066110225`) was paused the same day so new balance
  does not go to it. What to read: `newsletter_subscribers` with `reyes_reminder_consent_at` set (before migration 20261022120000: `source = 'reyes_reminder'`) against TikTok clicks.
- **Media upload fallback:** if the presigned upload host (`*.r2.cloudflarestorage.com`) times out, as on 2026-10-10 from the Mac,
  `POST /v1/media/upload-direct` (multipart `file`, API key, 25 MB max) returns the same kind of public URL.
- **Ad voices:** `node scripts/social/dub-clip.mjs <in.mp4> <out.mp4> <voiceId> "<line>"` replaces a generated clip's voice with an ElevenLabs line (`eleven_v4`) timed to the actor's own words (STT spans + atempo); video copied. Child voice: Leo `1tDEBGOo8EqEPApM49eJ`.
- **Inbox:** `node scripts/social/inbox.mjs` prints unanswered comments and unread DMs as JSON (read-only). `node scripts/social/reply.mjs dm <conversationId> "<text>"` answers a DM (adds Meta's human-agent tag when the 24 h window has closed) and marks the conversation read; `reply.mjs comment <postId> <commentId> "<text>"` answers a comment. Texts are approved by the owner first. First real sends 2026-10-12: three Instagram DMs (one four days old) and one TikTok comment reply, all accepted.
- `scripts/social/publish-first-posts.mjs` is the one-off of 3 Oct (already published).
- **Pinterest is blocked (found 2026-10-19):** every pin since 2026-10-10 failed with "Pinterest blocked the destination link as suspected spam"
  (all `meapica.shop` links; the 6 pins of 4-9 Oct are live, Zernio reports 0 impressions). Claim + appeal done 2026-10-19 (see Unblock status below); until the block is lifted the Pinterest leg of every post fails (the rest of the post publishes).
- **Native pins (2026-10-19):** `node scripts/social/render-pins.mjs <pins.json> [id]` renders 1000×1500 JPG pins from the example-book PDFs
  (cover, dedication, spread, portrait, grid, deadline layouts) and from the live free Reyes letter tool, and writes `pins.md` (title, board,
  UTM link, alt, description per pin). First batch: 15 pins (10 es, 5 ca) for the SEO landings in `docs/social/pinterest/2026-10-19/`,
  UTM `utm_campaign=org_q4-26-pins&utm_content=org_pi_pin_<id>`. Not scheduled: `schedule.mjs` does not read this folder.
- **Boards (created 2026-10-19 through Zernio `POST /v1/accounts/6ac2153cea6362e77f8beb54/pinterest-boards`, all public):** Cuentos personalizados para niños `1150669842234818144` (default), Regalos de Reyes para niños `1150669842234876604`, Regalos de Navidad para niños `1150669842234876606`, Regalos de cumpleaños para niños `1150669842234876607`, Cuentos personalizados por edad `1150669842234876608`, Contes personalitzats en català `1150669842234876609`. A pin targets one with `platformSpecificData.boardId`.
- **Unblock status (2026-10-19):** domain `meapica.shop` claimed on the Pinterest account (DNS TXT `pinterest-site-verification=…` added at Hostinger on `@`, nothing else touched; Settings > Enlace a Pinterest shows it connected). Link-block appeal filed through the Help Center form (Appeals > Pinterest blocked my site), Zendesk ticket **17012997**, answer goes to admin@casmar.tech. Until Pinterest lifts the block, pins to `meapica.shop` keep failing. The Help Center and settings work headless with the `pinterest` browser-session profile.

## Growth funnel + abandoned-preview reminders (2026-10-03)

- **Consent-independent funnel:** `stories.generation_started_at` / `stories.preview_ready_at` are set by the DB trigger
  `stories_funnel_timestamps` (first draft → generating, first preview-or-later status; the app never writes them).
  `node scripts/growth-funnel.mjs [--days N | --from YYYY-MM-DD --to YYYY-MM-DD] [--json] [--exclude-email X]` prints stories
  created → generation started → preview ready → order created → paid by Madrid day of story creation, with refunds, revenue
  (IVA incluido), a per-locale split and a per-source / per-campaign split from `stories.attribution` (first touch, no cookies;
  `(not captured)` until migration `20261019120000_story_attribution` is applied and for older stories). Read-only through the Management API (`/database/query/read-only`, token `SUPABASE_PAT`
  from env/.env.local or `~/.config/supabase-profiles/meapica`). Excludes showcase stories, test/e2e/admin users
  (`TEST_EMAIL_PATTERNS` in the script + `ADMIN_EMAILS` + `--exclude-email`) and 0 € paid orders. Falls back to story status
  until the migration is applied. `--json` feeds the weekly growth report.
- **Abandoned-preview reminders:** cron `/api/cron/preview-reminders` (vercel.json, every 15 min, `CRON_SECRET`; `?dry_run=1`,
  `?limit=N`, `?ignore_quiet=1`). Table `preview_reminders` (service role only). No new env vars: uses `RESEND_API_KEY`,
  `EMAIL_FROM`, `NEXT_PUBLIC_SITE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (unsubscribe + share-token keys). Cover images in the email
  go through `GET /api/preview-image/<share token>` (302 to a 10-min signed URL of the private bucket). Checks:
  `npx tsx scripts/check-preview-reminders.mts`.
- **Meta CAPI logging (2026-10-03):** `sendMetaPurchase()` logs one line per outcome (`sent (live|test:CODE): events_received=1
  fbtrace_id=…`, `REJECTED …`, `NOT confirmed`, `FAILED`) and every skip reason. Vercel prod env vars are `sensitive`: `vercel env
  pull` returns them EMPTY, so an empty pulled value is not evidence of an empty secret.

### Order step instrumentation + unfinished checkouts (2026-11-09)

- **Events** (`trackEvent()`, same consent rules as every event: Vercel cookieless always, PostHog/GA4 with analytics consent,
  Meta with ads consent): `pay_click` {placement main|sticky, format, consented, value, currency} on EVERY press of a pay button,
  before any validation (the sticky "Lo quiero" that only scrolls to the formats is not a press); `pay_blocked_consent` (same
  params) when that press was stopped by the unticked withdrawal box (the consent sheet opened). GA4 custom events of the same
  name, Meta `trackCustom`, Vercel funnel events (`placement` property; `scripts/vercel-funnel.mjs` lists them between step 6 and
  `checkout_started`). `InitiateCheckout` still fires only when the request to `/api/checkout` starts.
- **AddToCart** fires once per story (ref + `sessionStorage` `meapica_atc_<storyId>`); before, the radio's click + change sent it
  twice per tap and on every format change.
- **0 € orders** (100 % gift / creator codes, `amount_total = 0`): never a `Purchase`. Browser (success page): `gift_redeem` (Meta
  custom, GA4 `gift_redeem`, TikTok custom, PostHog), event id `gift_redeem_<session>`. Server (webhook): Meta CAPI and TikTok
  Events API send `gift_redeem` with the same id (deduped); GA4 MP sends nothing for them (MP can't dedupe custom events; the
  browser one counts). A paid gift-voucher sale stays a Purchase. Helper: `conversionFor()` in `src/lib/tracking/consent.ts`.
- **Checkout Sessions expire after 1 h** (`expires_at`, Stripe default 24 h), derived from the 2-min idempotency bucket so a replay
  sends identical params (`/api/checkout`). `checkout.session.expired` (already on the live endpoint) cancels the pending order and,
  first expiry only, sets `preview_reminders.checkout_abandoned_at` for the story: the reminder cron then sends the NEXT reminder at
  once with "pedido a medias" copy (still max 3 per story, quiet hours, waits while another order of the story is pending).
- **Stripe recovery not used, on purpose:** `consent_collection.promotions` only works for a US business with US customers, Stripe's
  automatic cart-recovery emails are a US invite-only beta for Payment Links, and a recovery URL creates a NEW session id with no
  `orders` row (verified in test mode 2026-11-09: metadata copied, `recovered_from` set), which `recordPaidSession` would answer
  with not_found → 500 forever. Our email links back to the preview, where `/api/checkout` creates the row and re-asks consent.

### Deploy order — unfinished checkouts (2026-11-09)

| Version | File | When |
|---|---|---|
| 20261109190000 | `preview_reminder_checkout_abandoned.sql` (`preview_reminders.checkout_abandoned_at`) | **before** the deploy (additive; the webhook and the reminder cron read/write it) |
| 20261117100000 | `preview_feedback.sql` (table `preview_feedback`, "¿Qué te frena?" answers; applied to prod 2026-11-17) | **before** the deploy (additive; `POST /api/stories/{id}/feedback` writes it) |

Applied to production 2026-11-09 (Management API, version recorded in `supabase_migrations.schema_migrations`) before the deploy.

### Referral + gift vouchers (2026-10-09)

- Webhook: no new event types. `checkout.session.completed` with `metadata.kind = gift_voucher` → voucher row +
  code + email (`src/lib/growth/gift-vouchers.ts`); book sessions additionally mint the order's referral code
  (best-effort, never retried from the webhook; the pipeline retries before rendering the PDF) and process the
  promotion code used (voucher redeemed / referral reward, retried by Stripe on failure). `charge.refunded` on a
  voucher payment deactivates its code + credit note.
- No new env vars. Voucher card links are HMAC-signed with a key derived from `SUPABASE_SERVICE_ROLE_KEY`.
- Rate limit `gift_voucher_checkout` (10 per hour per IP) on `POST /api/gift-voucher/checkout`.
- Setup (live, owner): `STRIPE_KEY=sk_live_… npx tsx --tsconfig tsconfig.json scripts/stripe-setup-catalog.mts --dry-run`, then without `--dry-run`.

### Deploy order — referral + gift vouchers (2026-10-09)

| Version | File | When |
|---|---|---|
| 20261009120000 | `referrals_and_gift_vouchers.sql` (`referral_codes`, `referral_rewards`, `gift_vouchers`, service role only) | **before** the deploy (additive; the webhook writes them) |

Order: apply the migration → deploy → run the setup script with the live key (features appear within 10 min, cache TTL).

### Deploy order — funnel + reminders (2026-10-03)

| Version | File | When |
|---|---|---|
| 20261003200655 | `funnel_and_preview_reminders.sql` (stories funnel columns + trigger + backfill, `preview_reminders`) | **before** the deploy (additive; the send-preview route degrades gracefully without it, the cron would fail) |

## Reyes deadline reminder (2026-10-22)

- Cron `/api/cron/reyes-reminders` (vercel.json, daily 09:00 UTC, `CRON_SECRET`; `?dry_run=1`, `?limit=N`, default 200).
  Sends only between `sendFrom` and `cutoff` (2026: 17-22 Dec), answers `{ migrationPending: true }` with 200 until
  migration `20261022120000_reyes_reminder` is applied. No new env vars (`RESEND_API_KEY`, `EMAIL_FROM`, unsubscribe key =
  service-role HKDF as the other marketing emails).
- Code: `src/lib/marketing/reyes-reminders.ts` (selection + claim), `src/lib/email/reyes-reminder.ts` (es/ca template),
  window in `src/lib/shipping.ts` (check: `node --experimental-strip-types src/lib/shipping.check.mjs`).
- **Order matters:** apply the migration BEFORE deploying the code: the new `/api/newsletter` writes
  `reyes_reminder_consent_at`, so without the column every Reyes opt-in would fail with a 500.

## Advent calendar (live since 2026-10-27, commit 982f9e9)

- Cron `/api/cron/advent` (vercel.json `*/15 6-11 * * *` UTC = 07:00–12:45 Madrid in December, `CRON_SECRET`;
  `?dry_run=1`, `?limit=N` default 150 max 400, dev-only `?now=`). Sends only to confirmed rows (`confirmed_at` set) and
  only on 1–24 Dec (Spain date); several runs a
  morning so a deferred batch goes out on the next one. Answers `{ migrationPending: true }` with 200 until migration
  `20261027120000_advent_subscriptions` is applied.
- Resend: one email per subscriber (attachments cannot go through `/emails/batch`), sequential, ≥ 150 ms apart (team
  limit 10 req/s shared with the other crons), 40 MB max per email. `sendEmail` now takes `attachments`
  (base64 `content`, `filename`, optional `content_id` for the inline portrait). No new env vars.
- PDFs: `@react-pdf/renderer` (20×20 cm, `src/lib/advent/pdf.tsx`, embedded fonts, body type fitted per door); webp art →
  JPEG with `sharp` (`src/lib/advent/assets.ts`, read from /public or fetched from `NEXT_PUBLIC_SITE_URL` on Vercel).
  Measured locally: one door ≈ 0.3 s, the 25-page compilation ≈ 2–8 s (name-only PDFs are cached per run by
  locale + door + name + gender). Email art: `GET /api/advent/art/{door}` (JPEG, long cache; Outlook ignores webp).
- Routes: `GET /api/advent/me`, `POST /api/advent/subscribe` (double opt-in: sends the confirmation email inline),
  `POST /api/advent/confirm` (button of `/[locale]/advent/confirm`), `POST /api/advent/unsubscribe` (one-click + page),
  `GET /api/advent/pdf`, `POST /api/characters` (character-only save, same validation as `POST /api/stories`).
- **Deploy order:** apply the migration, then deploy. Account erasure also deletes `advent_subscriptions` (tolerates the
  table missing).

## Creator programme (live 2026-10-23)

- No new env vars. Uses `ADMIN_EMAILS` (`/admin/creators`), `OPS_ALERT_EMAIL` (payout request emails, fallback
  `GELATO_OWNER_EMAIL`), `STRIPE_ENVIRONMENT` + keys, `SUPABASE_SERVICE_ROLE_KEY`.
- **New webhook event `charge.dispute.closed`** (a lost chargeback voids the commission): in `WEBHOOK_EVENTS` of
  `scripts/stripe-setup-catalog.mts`; enable it on the LIVE and TEST endpoints (re-run the script with
  `--webhook-url=<the endpoint URL>` or add the event in the Dashboard). Without it, a lost chargeback keeps paying
  commission.
- Stripe: no setup script step. Each credit creates its own coupon `meapica_creator_credit_<uuid>` + one promotion code
  at runtime; it copies `applies_to` from `meapica_referral_10` (exists in LIVE, verified 2026-10-23). Audience codes
  stay as created by `scripts/social/create-creator-codes.sh` (coupon `pUqYq48o`, expire 2027-01-06).
- Seeding the existing creators: write `creators.csv` (`<handle>,<login email>` per line), then
  `node scripts/social/seed-creators.mjs creators.csv` (LIVE Stripe read, dry run) and `--apply` to insert into the
  Supabase project of `.env.local` (production), one row at a time (duplicates / invalid rows reported, never abort).
  New creators later: `/admin/creators`. Then `node scripts/social/backfill-creator-commissions.mjs` (dry run) and
  `--apply` for audience-code orders paid since 2026-10-06, before the deploy.
- Checks: `node --experimental-strip-types src/lib/creators.check.mjs`; `bash supabase/tests/creator_withdraw.check.sh`
  (spins a throwaway local Postgres from Homebrew `postgresql@16`, tests the double-spend guard, deletes it).

### Deploy order — creator programme (2026-10-23)

| Version | File | When |
|---|---|---|
| 20261023120000 | `creator_programme.sql` (orders promotion columns, `creators`, `creator_commissions`, `creator_withdrawals`, RPC `creator_withdraw`) | **before** the deploy (additive; the webhook writes them on every promotion-code order and refund) |

Order: apply the migration → deploy → enable `charge.dispute.closed` on the webhook endpoints → seed creators →
backfill → check `/admin/creators`.

## Customer reviews (2026-10-19)

- Cron `/api/cron/review-requests` (vercel.json, daily 10:00 UTC, `CRON_SECRET`; `?dry_run=1`, `?limit=N`). Answers
  `{ migrationPending: true }` with 200 until migration `20261019150000_reviews` is applied, so the cron can ship first.
- No new env vars: `RESEND_API_KEY`, `EMAIL_FROM`, `NEXT_PUBLIC_SITE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (review and
  moderation link keys), `OPS_ALERT_EMAIL` (owner email per new review, fallback `GELATO_OWNER_EMAIL`).
- Trustpilot: `TRUSTPILOT_REVIEW_URL` constant in `src/lib/product-facts.ts`, empty until the owner creates the profile
  (TODO); empty = link hidden.
- Moderation: link in the owner email (`/api/reviews/moderate?t=…`, confirm page + POST) or SQL in the dashboard:
  `update public.reviews set status = 'hidden', updated_at = now() where id = '…';`

### Deploy order — customer reviews (2026-10-19)

| Version | File | When |
|---|---|---|
| 20261019150000 | `reviews.sql` (`orders.shipped_at/delivered_at` + trigger + backfill, `orders.review_request_sent_at`, `reviews`, service role only) | before or after the deploy: the cron, the review API and the public pages degrade without it (no requests, 503, no reviews) |

Recommended: apply the migration, then deploy, then run `?dry_run=1` once to see how many orders are due.

## Product feeds — Google Merchant Center + ChatGPT (2026-10-02)

Black Friday 2026: while `isBlackFriday(today)` every item carries `sale_price` (Google also
`sale_price_effective_date` = `2026-11-13T00:00+0100/2026-11-30T23:59+0100`, so Google stops it at the end even with a
stale fetch); `price` stays the list price. ChatGPT has no date field: `sale_price` disappears on the first hourly rebuild
after the end. The linked landing pages show both prices (home hero/quality/FAQ, `/es/themes/*` "desde" + FAQ prices,
`/es/gifts/three-kings` format prices). Checked by `scripts/check-merchant-feed.mts`.

- **Google feed = printed items only (2026-11-21).** Merchant disapproved all 21 items for Shopping ads with
  `ebooks_policy_violation` ("Digital books not supported"): the PDF item and the "(incluye PDF)" in printed titles. Now
  `buildGoogleMerchantXml` drops non-printed items and printed copy never names the PDF (checked: the XML has no "PDF").
  The ChatGPT feed keeps the PDF item.
- **URLs (static, re-rendered at most hourly since 2026-11-10, `revalidate = 3600`):** `https://meapica.shop/feeds/google-merchant.xml` (RSS 2.0 + `g:` namespace) and
  `https://meapica.shop/feeds/openai-products.jsonl` (ChatGPT product feed spec, same data). Not in the sitemap, `X-Robots-Tag: noindex`,
  allowed by robots, outside the locale middleware (matcher skips `.xml` / `.jsonl`).
- **Code:** `src/lib/merchant-feed.ts` (builders, all facts from pricing / product-facts / shipping), routes in `src/app/feeds/*/route.ts`.
  Check: `npx tsx --tsconfig tsconfig.json scripts/check-merchant-feed.mts [http://localhost:3034]` (spec fields, prices = PRICING /
  STRIPE_CATALOG, postcode coverage, images; with a base URL also the served bytes).
- **Items:** 3, one per format, ids = the home Product JSON-LD skus (`meapica-hardcover` 49.90 EUR, `meapica-softcover` 34.90 EUR,
  `meapica-digital-pdf` 9.90 EUR, VAT included), all linking to `/es` (shows every price). `identifier_exists=no` (made to order),
  brand Meapica, `google_product_category` 543543 Print Books / 543542 E-books, age_group kids, is_bundle no. Shipping in the feed:
  free, ES postcodes 01000-34999, 36000-37999, 39000-50999 (no Canarias/Ceuta/Melilla), handling 2-4 + transit 5-6 business days
  (= the 7-10 day promise; the split is an estimate). Because the feed sends a shipping price, Merchant Center ignores account
  shipping settings for these items.
- **Story-world items (2026-11-10; Papá Noel and Tió editions added 2026-11-17): 21 items in season, 15 out of it.** On top of the 3 format items, one item per world with
  its own landing page and printed format: `FEED_WORLDS` = every slug of `THEME_TEMPLATE` (dinosaurs, space, pirates,
  superheroes, magic-forest, safari → `/es/themes/<slug>`) + `SEASONAL_FEED_WORLDS` (Papá Noel `christmas` and Tió `tio`, both on `/es/gifts/christmas`; Reyes on `/es/gifts/three-kings`;
  block `SeasonalEdition`, copy `seo.gifts.<gift>.<edition|editionTio>`). Ids `meapica-<world>-<hardcover|softcover>`, title "Cuento personalizado de dinosaurios con su nombre ·
  Tapa dura 20 × 20 cm", description opens with the story title and synopsis, ages from the template. Same price,
  shipping and attributes as the format items. Rules kept by `check-merchant-feed.mts`: an item exists only if its landing page
  names the world and quotes both printed prices (`{hardcover}` / `{softcover}` in its copy), and each seasonal edition is listed
  only while `isTemplateAvailable(<id>)` (last order day 6 Jan; gone on the 7th without a deploy). Chef, castle, inventor
  and candy have no theme page yet, so no item: adding a slug to `THEME_TEMPLATE` (+ its `WORLD_SUBJECT` title fragment and
  images) adds its two items. No `item_group_id`: hardcover / softcover is not one of Google's variant attributes.
- **Images:** `public/images/feed/*.jpg` 1500 × 1500, the Noa showcase book in the site's own mockup + its cover art, with the IPTC
  `DigitalSourceType = trainedAlgorithmicMedia` XMP tag Google requires on AI-generated images. Rebuild (dev server on 3013):
  `npx tsx --tsconfig tsconfig.json scripts/build-merchant-feed-images.mts` (uses `/es/dev/book-mockup` with `cover/title/name/spine/panorama/scale` params).
  World images (`meapica-<world>-hardcover|softcover|art.jpg`, 21 files): same mockup with the newest real example book of that
  world from `/api/showcase` (dinosaurs, space, pirates, magic-forest), else the world's own art with the story title and no
  child name (superheroes, safari, reyes). Rebuild only those: append `http://localhost:3013 worlds` to the command.

**Status 2026-10-02: LIVE.** Account `5865149718` "Meapica", domain claimed, free listings ENABLED (ES). Data source
`10756117518` (daily fetch 06:00 Madrid), return policy `9351866615` (NO_RETURNS), customer service hola@meapica.shop.
**2026-10-23:** website changed to `https://meapica.es` and claimed (Merchant API `accounts/5865149718/homepage` + `:claim`,
`claimed: true`); data source fetch URL → `https://meapica.es/feeds/google-merchant.xml` (fetch triggered). Item links and images
in the feed already use `.es`. Customer service email `hola@meapica.es` + URI `https://meapica.es/es/legal` and data source
name "Meapica feed (meapica.es)" updated the same day. Return policy `9351866615` URL is still `https://meapica.shop/es/legal`
(the Merchant API has no update for it, only delete + create; the URL 308s to `.es`, so left as is).
**2026-10-23 evening:** account suspended for "Información engañosa" (automated, right after the website change). Fixed in the UI:
account shipping policy "Política de envío 20 43" (Spain, all products, free, handling 2-4 + transit 5-6 = 7-10 business days,
cut-off 14:00 Madrid); return policy "Estándar para España" (no returns, no exchanges, URL `https://meapica.es/es/legal`,
status Verificada; the old `9351866615` no longer listed); customer service phone `+34 606 404 251` (also on the site:
footer, legal notice, Organization JSON-LD, llms.txt; `SUPPORT_PHONE` in `src/lib/support.ts`). Pending (owner only):
identity verification with an ID document, then "Solicitar revisión" in Merchant Center › Problemas de la cuenta.
API access: service account `cana-agent@casmar-analytics.iam.gserviceaccount.com` is Admin in Merchant Center, Merchant API
enabled in GCP `casmar-analytics` and registered (`developerRegistration:registerGcp`); token with scope
`https://www.googleapis.com/auth/content` WITHOUT `sub` (no DWD). Item-level `postal_code` is rejected for ES
(`region_not_allowed`), so printed items ship country-wide in the feed; Canarias/Ceuta/Melilla are blocked at checkout.

### Merchant Center setup — OWNER (merchants.google.com, signed in as admin@casmar.tech)
1. Create the account: business name **Meapica**, country **Spain**, time zone Europe/Madrid, website `https://meapica.shop`;
   "Where do customers buy" = on your website.
2. **Business info:** legal name Xavier Huix Trenco, address Carrer Aribau 140, 5º, 08036 Barcelona, customer service email
   admin@casmar.tech; logo `public/images/icon-512.png`.
3. **Verify + claim** `meapica.shop` (Business info → Website): choose the **Search Console** method (property
   `sc-domain:meapica.shop` is already verified under admin@casmar.tech), then **Claim**.
4. **Shipping** (Settings → Shipping and returns → Shipping services → Add): name "Envío estándar", country Spain, currency EUR,
   areas = postcodes 01000-34999, 36000-37999, 39000-50999; order cut-off 23:59 Europe/Madrid; handling 2-4 business days, transit
   5-6 business days, Mon-Fri; rate **free**. (Backup only: the feed already carries the same shipping.)
5. **Returns** (Settings → Shipping and returns → Return policies → Add, country Spain): **No returns** ("doesn't accept returns",
   personalised goods, art. 103 c LGDCU); policy URL `https://meapica.shop/es/legal`. Note in the policy text: defects or transit
   damage reported within 30 days of delivery are reprinted free.
6. **Tax:** nothing to set (only US/CA have tax settings); prices are submitted VAT-inclusive as Spain requires.
7. **Feed** (Products → Add products → Add products from a file → **Add a file link**): URL
   `https://meapica.shop/feeds/google-merchant.xml`, no username/password, frequency **Daily**, 06:00 Europe/Madrid, country Spain,
   language Spanish, name "meapica-xml". Click "Fetch now" once, then check Products → Needs attention.
8. **Free listings** (Growth / Marketing → Manage programs, or Settings → Apps & services): enable **Free listings**. Shopping ads
   only when paid search starts (link Google Ads from the same screen).
9. Optional: link GA4 property 556936860 (Settings → Linked accounts) for conversion reporting.

### ChatGPT (OpenAI) — OWNER
Merchant onboarding is by application (chatgpt.com/merchants). When accepted, give them the JSONL URL above (or their SFTP upload);
`is_eligible_checkout` is false (no Instant Checkout integration).

## Google Ads (2026-11-20)
- Account **Meapica 558-793-9439** (ES, Europe/Madrid, EUR), owner admin@casmar.tech, payments profile 8696-9457-2742 (NIF ES41649433K, Revolut ••4037). Linked: Merchant Center 5865149718, GA4 556936860. Manager link: MCC "claude" 875-254-9388, so the API works with `~/.config/google-ads/licita-ia.yaml` (`login_customer_id` = MCC, `customer_id` 5587939439).
- Conversion: GA4 import "Meapica (web) purchase" ENABLED + primary (paid orders only since 2026-11-09). "begin_checkout" import stays hidden.
- Campaign "Meapica Shopping Navidad 2026" (24522769578): Standard Shopping, all products, 10 €/day, Maximize clicks with a 0,50 € CPC ceiling, Google Search only, Spain without Canarias/Ceuta/Melilla, 24-11 → 20-12-2026. Created PAUSED, ENABLED 2026-11-20 with owner OK. Kill rule: pause when spend hits 100 € with 0 sales.
- 2026-11-21: Campaign "Meapica Search Català Nadal 2026" (24535386637): Search, 5 €/day, Maximize clicks with a 0,60 € CPC ceiling, Catalonia only, languages ca+es, 10 Catalan phrase keywords, 1 RSA (no prices: Black Friday ends 30-11) to `/ca/personalized-books/in-catalan?utm_source=google&utm_medium=cpc&utm_campaign=search-ca_q4-26`, 22-11 → 20-12. Created PAUSED, ENABLED 2026-11-21 with owner OK.
- 2026-11-21: Meta campaign `mpc_meta_pack-reyes-v2_es_q4-26` (120252322795360661) PAUSED via Graph and TikTok ad 1882381688260737 PAUSED via Zernio (owner decision: in-app social traffic, 1 sale for ~170 € Meta lifetime).

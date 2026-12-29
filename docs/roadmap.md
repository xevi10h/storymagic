# Roadmap

## Overview

The roadmap is divided into 6 phases, from foundation to scale. Each phase has clear deliverables and a "done when" criteria. We prioritize speed to first real sale over perfection.

---

## Story coherence follow-ups (2026-12-29, Nicasio case, see docs/generation-pipeline.md › Coherence gate)

- [ ] Forest tree text says "el jardín" (fountain / stars "del jardín") while the book is in a forest: 5 of 20 stored refrain books printed a garden from nowhere. Reword the tree in `src/lib/story-trees/forest.ts` (es/ca/en/fr) or name the garden inside the forest.
- [ ] Judge noise: one call flips ~9 % of identical pages. Before using the gate to BLOCK (not only repair), try two votes or a re-judge of rewritten pages only, and measure on a larger set (n ≥ 30 plans).
- [ ] Read `generated_text.bookPlan.audit` on the next 50 previews: how often the gate fires, what it rewrites, any repair that made a page worse.
- [ ] Companions named before they are introduced ("La Tita el mira" with no "una dinosaure petita") are the most frequent remaining finding; consider a cast field "how the text introduces them" checked on their first page.
- [ ] Customer story 11a5561c (ordered) still has the old text: owner decision whether to regenerate its text before printing.

## SEO audit 2026-12-01 (Claude SEO plugin, `docs/seo-audit-2026-12-01/ACTION-PLAN.md`)

- Done 01-12: Product JSON-LD carries the Christmas sale price on every page (was home only); seasonal edition cards show the printed delivery cut-off (Nochebuena / Reyes) instead of "hasta el 6 de enero"; gift-voucher button shows "IVA incluido".
- Pending, after the 08-12 SEO reading: /ca titles and metas, readable excerpt on `/es/gifts/christmas`, `/es/compare` retitle ("alternativas a Mumablue"), hero `priority` on 21 pages, thin `/gifts/*` and `/themes/*` landings, off-site presence (reviews, roundups, `sameAs`), "incluye PDF" in offer names (Merchant disapproved e-books 21-11: confirm).

## Early-reader option on the creation page (2026-11-19)

- Offer «primers lectors / primeros lectores» in the creation flow (age 4-6): the Book Plan writes the manuscript in capitals with ≤ 15 words per page and sets `generated_text.earlyReader`, so no manual adaptation is needed. Today the flag exists (viewer + PDFs) but only support sets it on a copied book.
- Then: map-game labels in capitals straight from `buildMapGame` when the flag is on.

## January 2027: undo the Christmas 2026 temporary changes (dated 2026-11-10)

Shipped for the Christmas / Reyes 2026 campaign after the SEO audit of 2026-11-10. Both are temporary by owner decision:

- [ ] **From 7 January 2027: revert the en/fr noindex.** Set `NOINDEX_LOCALES` to `[]` in `src/lib/seo-index.ts` (one line: robots meta,
  hreflang and sitemap follow). Then resubmit `sitemap.xml` in Search Console and request indexing of `/en` and `/fr`. Only if es/ca
  coverage is healthy by then (check URL Inspection for the es money pages first); otherwise keep it and re-date this item.
- [ ] **From 7 January 2027: remove the home Christmas / Reyes block.** Delete the `HomeSeasonBlock` import and its line in
  `src/app/[locale]/page.tsx`, the file `src/components/seasonal/HomeSeasonBlock.tsx` and `seo.home.season` in the 4 message files.
  (It already renders nothing after 5 January, so this is clean-up, not an emergency.)
- [ ] **From 7 January 2027: Christmas look of the site (added 2026-11-17).** It switches itself off with the season banner (the hero
  title `hero.titleSeason`, the holly sprig and the "Cuentos de Navidad" row of the world picker only render inside `seasonBanner(today)`
  or while a seasonal world is available). Clean-up only: `Hero` `season` prop, `src/components/seasonal/HollySprig.tsx`, the
  `--season` token if nothing else uses it.
- [ ] **From 7 January 2027: home pine hero + Advent band (added 2026-11-28).** Both switch themselves off (hero with
  `seasonBanner`, band after 23 Dec). Clean-up only: the `tone`/`seasonCover` branch in `Hero.tsx`, `.season-snow` in `globals.css`
  (also used by the `/advent` hero), `AdventHomeBand.tsx` + its line in `src/app/[locale]/page.tsx`, `hero.coverCaptionSeason`
  (4 locales) and `advent.homeBand` (es, ca).
- [ ] Before the next season (October 2027): bump `availableUntil` of the `christmas` and `tio` worlds too (both added 2026-11-17).
- [ ] Before the next season (October 2027): bump `availableUntil` of the Reyes world in `src/lib/create-store.ts`; the Reyes block on
  `/gifts/three-kings` and its two Merchant feed items come back by themselves.
- [ ] After the deploy of 2026-11-10 (owner / browser-session): Merchant Center › fetch the feed again and check the 14 new items are
  approved; Search Console › request indexing of `/es/gifts/three-kings`, `/es`, `/es/gifts/christmas`, `/es/christmas-delivery`,
  the six `/es/themes/*` and `/ca/gifts/three-kings`; resubmit the sitemap.
- Ideas from that audit not done (out of the approved scope): theme pages for chef, castle, inventor and candy (each would add two
  feed items), "Alternativas a Hurra Héroes" section on `/compare`, birthday and 5-7 titles, descriptive `alt` on hub cards,
  Product JSON-LD only where both prices are visible.

## TikTok test campaign (2026-11-18)

- [ ] **Owner, before 25-11:** claim the TikTok For Business offer "spend $200, get $200" (mail 18-11 at admin@casmar.tech). Terms:
  spend $200 on eligible campaigns within 30 days of claiming; the $200 credit arrives 1-7 days later and expires 30 days after
  the claim; once per advertiser. Check it is for advertiser `7691596144782180404` (owner of pixel `DAV0N7JC77U88MSOEFPG`;
  the mail does not name it). Claiming 23-25 Nov and spending the first $200 by ~5 Dec leaves the credit for the Reyes push.
- [ ] **Owner, before any paid TikTok traffic:** Events Manager › pixel "Meapica" › Settings: turn off automatic event setup /
  automatic click capture. Today it posts button text such as "Crear el libro de Zoraida" (the child's name) to TikTok.
- [ ] Optimise the campaign on Purchase (browser + Events API, same `purchase_<session>` id); InitiateCheckout as fallback while
  Purchase has too few events. Christmas printed cut-off 10-12, Reyes 22-12 (`src/lib/shipping.ts`), so the $400 should run
  23-11 → 20-12 at the latest.
- [ ] Creatives: 9:16 videos with the real printed book (Noa/Leo samples still to re-order) and creator UGC with ad permission.

## Funnel findings (2026-11-17, report https://claude.ai/artifact/Eb3yHtqJkKCsKfXonTfUYN)

- [ ] Mobile conversion changes of 2026-11-17 (PDF row, email as third field, WhatsApp) + the on-time guarantee of 2026-11-21
  (replaced the money-back promise): compare the preview → checkout and checkout → paid rates of the 3 weeks after against
  20 Oct – 16 Nov; in January 2027 count late-delivery refund claims vs printed orders before the cut-offs and decide whether
  the guarantee extends to the regular 7-10 business-day promise outside the season.
- [ ] Stripe Dashboard › Payment methods: switch off Bancontact, EPS, MB WAY and Satispay (irrelevant in Spain, they lengthen
  the phone checkout). The CLI key cannot write that setting.
- [ ] Read the "¿Qué te frena?" answers once ~30 are in (`preview_feedback`), then decide the order-screen redesign. Since 2026-12-17 it asks only at the end of the book / on exit, and the preview stops after scene 3: compare page-flip depth and preview → pay click before/after (22-11 → 17-12 baseline: 306 previews → 86 pay clicks).
- [ ] Owner: PostHog personal API key (phx_) to `~/.config/meapica/posthog_key` so session replays and `create_step` can be read.
- [ ] Vercel Web Analytics was disabled on 2026-11-13 (cancels 2026-11-20): steps 1–2 are unmeasured until it is back.
- [ ] Meta "pack-reyes-v2": 121 € → 102 previews → 0 sales (20 Oct – 16 Nov). Owner decision pending: pause.
- Ideas: ask for the email on the painting screen (41 % fill "De parte de", 4 % leave an email); Apple Pay / Google Pay
  in Checkout (nobody who abandons reaches the address form).

## Painting screen + preview follow-ups (2026-11-16)

- **Decided 2026-11-16 (owner): reuse.** The final book must keep the approved preview cover + scenes 1-3 (upscaled to print size) and paint only the other 9 in the same look. Today `final-book.ts` repaints everything from new sheets, so the drawings change after purchase. Open questions: upscaler (1024² medium → 2432² / cover 2672×2912), and making scenes 4-12 match the preview sheets' style.
- `BookRevealOverlay` still shows the bare cover art (no title): make it the same printed-book mockup as the painting screen.
- Cover cross-fade in `CoverFace` when the painted art replaces the plain board.

## Domain move meapica.shop → meapica.es (2026-10-23)

Code, docs, Resend, Supabase allow-list and GSC property done (see `docs/stack.md` › Domains). Remaining:
- At deploy: Vercel env `NEXT_PUBLIC_SITE_URL`, `EMAIL_FROM`, `RESEND_API_KEY` (.es key); Vercel `meapica.es` redirect removed,
  `www.meapica.es`/`www.meapica.shop` → `meapica.es`; Supabase Site URL + SMTP sender `pedidos@meapica.es`.
- Done after deploy (2026-10-23): GSC sitemap + Change of address .shop → .es; Bing `meapica.es` verified (DNS CNAME) + sitemap
  (Bing has no site-move tool); IndexNow ping (94 URLs); Merchant Center website `.es` claimed + feed URL on `.es`; Gmail
  "Send mail as" `hola@meapica.es`; Stripe live + test webhooks and Resend inbound webhook on `.es`; cana → `sc-domain:meapica.es`.
- Also done 2026-10-23: Meta domain `meapica.es` verified (DNS TXT); Gelato webhook on `.es` (owner, by hand); `meapica.shop` is a Vercel domain-level 308 → `meapica.es`
  (incl. `/api`) since ~15:00.
- Vercel BotID replaces Cloudflare Turnstile (2026-10-27, local on `local`, not deployed; docs/stack.md › Anti-abuse).
  Deploy: (1) ship as usual (`push local:main`), no Supabase change: Supabase CAPTCHA stays ON (service-role calls skip it,
  and it keeps blocking direct anon-key sign-ups), so a `vercel rollback` to the Turnstile build keeps working too;
  (2) smoke on a real phone (headless browsers are likely flagged on prod): meapica.es → /create step 3 → Vercel logs `[botid] guest_session human`
  + `prepare human`, email login code arrives; (3) delete `NEXT_PUBLIC_TURNSTILE_SITE_KEY` in Vercel (unused). If real
  visitors get 403s: `BOTID_MODE=monitor` in Vercel prod + redeploy. After a few ad nights: read `[botid] … bot` share
  and `[guest-cap] … refused` lines, tune the caps (src/lib/rate-limit.ts).
- Still open:
  - Owner, in the Instagram app: @meapica_books website `meapica.shop/es` → `meapica.es/es`. TikTok bio link: owner (headless blocked).
    (Facebook page website and Merchant Center contact moved to `.es` on 2026-10-23.)
  - Renew `.shop` yearly (keep forever: printed QR codes).
- **SEO reading 2026-11-21 (GSC API + curl as Googlebot): the move is only half done in Google's index.** No technical error on
  `.es` (canonical, hreflang, robots and internal links correct; every sitemap URL 200 and self-canonical). But Google has not
  recrawled most `.shop` URLs since mid-October: `meapica.shop/es/gifts` had 246 impressions in 28 days while `meapica.es/es/gifts`,
  `/es/gift-voucher`, `/es/themes/dinosaurs` and `/es/tools/letter-to-the-three-kings` are "URL is unknown to Google", and for
  `/es/personalized-books/in-catalan` Google keeps the `.shop` URL as canonical. Two domain flips in five days (.es → .shop on 19-10,
  .shop → .es on 23-10) slowed the consolidation. Impressions: `.shop` 82 + `.es` 48 in the first 4 days of week 47, average position 33-37.
  - [x] Old-URL sitemap `src/app/sitemap-shop-legacy.xml/route.ts` (deployed to production 2026-11-21): the live sitemap with the host
    swapped to `meapica.shop` (96 URLs, es + ca). All 96 checked: 308 → same path on `.es` → 200, self-canonical, no noindex.
    Google's site-move guide asks for this sitemap so the old URLs get recrawled and their redirect seen. Not in robots.txt nor the index.
  - [ ] After deploy (owner or a session with GSC write access): submit `https://meapica.shop/sitemap-shop-legacy.xml` in the
    `sc-domain:meapica.shop` property. Keep the Change of Address on. Remove the route after 2027-03-31 or once `.shop` has no indexed pages.
  - [ ] **Measure 2026-12-08:** URL Inspection of `meapica.es/es/gifts`, `/es/gift-voucher`, `/es/personalized-books/in-catalan` (Google canonical
    must be `.es`), weekly impressions of both properties (`.shop` should fall, `.es` rise).

## Preview shows the whole story (2026-11-16, branch `feat/preview-full-story`)

Audit: 189 previews → 2 sales in 30 days; the 3 free scenes showed only the real-world opening and a one-line threshold, never
the parent's choices, the companion or the fantasy world. Built (not deployed): beat map front-loaded (story path step 1 by slot 2,
docs/generation-pipeline.md › Book Plan), the text of all 12 scenes readable before ordering with a locked art placeholder for
scenes 4–12 (docs/user-experience.md › Su libro), optional "¿Dónde vive?" on screen 1 (no city → home and street, no invented town).
- [ ] After deploy: read the funnel 7 and 14 days later (`preview_shown` → `checkout_started` → paid) against the 189 → 2 baseline.
- [ ] Ads: since 2026-12-17 the preview shows only the start of the story (scenes 1–3). Never claim "lees toda la historia" in ads;
  check the live Meta/Google ads for "See the whole book before you pay" (`docs/ads/creative-pack.md`) and say "Ves su libro antes de pagar" instead.
- [ ] Consider measuring whether parents reach the last scene of the preview (a `preview_read_to` event on the page index).

## Order step conversion (2026-11-09)

Shipped: "llega a tiempo" card per format, "Por dentro" thumbnails, consent sheet instead of a blocking box, honest guarantees,
`pay_click` / `pay_blocked_consent`, AddToCart once per story, `gift_redeem` instead of Purchase for 0 € orders, 1 h Checkout
Sessions + "pedido a medias" reminder for consenting parents (docs/product-spec.md › Order step, docs/stack.md).
- [x] **First read 2026-11-11** (2 days): 20 saw step 6, 3 `pay_click`, 0 `pay_blocked_consent`, 3 checkouts, 1 paid. The
  problem is price/trust before the press, not the box. Shipped the same day: softcover preselected, FAQ before the ways out,
  email box on the painting screen (docs/product-spec.md › Order step, 2026-11-11).
- [ ] **Read again 2026-11-16** (`node scripts/vercel-funnel.mjs --since 2026-11-11T20:00:00Z`) and `preview_reminders` count
  (was 4 rows ever on 2026-11-11).
- [ ] **Real photos of the printed book** on the order step (next to the formats) and the landing: showcase books Noa/Leo arrive
  12-16 Nov; ask the 4 creators who got gift books for photos. Biggest trust gap found in the audit (only a drawn 3D mockup).
- [ ] **Owner (legal):** confirm with the gestor/lawyer whether the withdrawal acknowledgement for the included PDF (art. 103 m)
  may be given by the pay button itself instead of the box / "Acepto y voy al pago" sheet. Not changed without that.
- [ ] Optional unticked "Avisadme si no termino el pedido" consent at the pay step for logged-in parents, so abandoned-checkout
  emails reach more than the few who ticked the preview reminder (3 consents in total as of 2026-11-09).
- [ ] Real reviews: the review-request emails (docs/product-spec.md › Customer reviews) are the only source; show a rating on the
  order step only once there are real ones.

## Next up (2026-10-03, after the Phase 0 QA + SEO/GEO/social review)

State measured 2026-10-03: 14 of 132 sitemap URLs indexed, 1 impression, 0 organic sessions, 0 orders; 9 social posts live, only the Facebook Reel got reach (223 views), 0 followers.

- [x] **Phase 0 deployed 2026-10-03** (SEO + conversion + funnel/preview reminders); migration `20261003200655_funnel_and_preview_reminders.sql` applied to production the same day.
- [x] **Right after the deploy:** IndexNow pinged 2026-10-04 (88 URLs, HTTP 200). Still open: owner requests indexing in Search Console for ~15 money URLs (`/es/gifts`, christmas, birthday, `/es/christmas-delivery`, `/es/examples` + slugs, the three `/es` age pages, `/es/themes`, `/ca/gifts/sant-jordi`).
- [ ] **Daily social runner** (Zernio): built 2026-10-04 (`scripts/social/schedule.mjs`, content in `docs/social/posts/<date>/`, see `docs/stack.md` › Social). Content ready for 5–11 Oct. Open:
  - Owner: run `node scripts/social/schedule.mjs --schedule` (the agent is not allowed to publish). To move it to Claude cloud routines (owner asked 2026-10-04): add `ZERNIO_API_KEY` + `ELEVENLABS_API_KEY` to the cloud environment, allow `zernio.com`, `media.zernio.com`, `api.elevenlabs.io`, `meapica.shop`, `cdn.jsdelivr.net` in its network policy, install the Claude GitHub App on the repo; then create three routines: daily publish (09:00 Madrid), weekly content (Thursday), inbox check (hourly, daytime).
  - Content for 12 Oct onward follows `docs/social/playbook.md` (week 1 was redone on 2026-10-04: narrated stories, search-led answers, a saveable carousel). `docs/ads/organic-calendar.md` is the older ad-like plan: reuse its topics, not its formats.
  - Next formats: name reveal series (one cover per popular name), Pinterest-native pins (2:3 images per SEO landing, seasonal boards: Reyes, cumpleaños) now that Pinterest and YouTube are connected (2026-10-04), nano-creator programme (gift printed books for content rights) for real reaction video.
  - Owner: listen to the narrator samples (`docs/social/audio/voice-samples/`) and the 5 music tracks, none was checked by ear; confirm or swap the voice (default "maria").
  - Hourly inbox check: `scripts/social/inbox.mjs` lists unanswered comments and unread DMs (0 today). The hourly routine runs since 2026-10-06 (each item pushed once plus a daily summary since 2026-10-12); `scripts/social/reply.mjs` answers DMs and comments (2026-10-12, used for the first replies).
  - Funnel review 2026-10-12 (28 days): 0 paid orders. GA4 15 users / 24 sessions (consent-gated); GSC 2 clicks, ~200 impressions, 29 of 92 sitemap URLs indexed; ~4,500 social views in the first week. Only two strangers reached a preview (both 2026-10-09) and one started checkout (TikTok in-app browser, Android, softcover 34,90 €) and left on the Stripe page. Open: no cookieless visitor count (true traffic unknown); checkout is card-only (`payment_method_types: ["card"]` in `src/lib/checkout/session.ts`); a guest who leaves has no email, so the abandoned-preview reminders have never sent one (`preview_reminders` is empty); `growth-funnel.mjs` counts ~20 internal QA guest stories of 27-30 Sep as real.
  - Idea (2026-10-12): sibling book with two protagonists. Two creators with two children asked for it in one week (@familiabellugueta explicitly); today we give one code per child. Needs two face anchors and Book Plan changes in the generation pipeline: scope before committing.
  - `docs/ads/creatives/static-preview-{es,ca}.png` say "Míralo entero antes de pagar": since 2026-11-16 the preview shows the whole story's text but only 3 of 12 illustrations, so the headline should say "Léelo entero antes de pagar" before using them again.
- [ ] **First external links / citations:** pitch the free Reyes letter tool and `/compare` to parenting sites and gift guides; open a Trustpilot or Google profile. Nothing off-site exists for search or AI engines to cite.
- [ ] **Lead with Catalan in SEO** (only query set with no commercial competitor): link in-catalan from Sant Jordi + Catalan posts, pitch Catalan parenting media.
- [ ] Re-add en/fr to the sitemap (`SITEMAP_LOCALES`) once es/ca are indexed.
- [ ] Hero cover: source is 640 px, soft on desktop retina (shown at 440–480 CSS px). Re-export at 1080+ from the print render.
- [ ] Small QA findings: Product JSON-LD missing on the 3 hubs + 2 guide pages (76 of 94 have it); legacy `/ejemplo/<uuid>` takes two redirects; Catalan hero CTA "Crear el llibre de Martina" lacks the personal article; examples index has 5 cards in a 4-column grid; "Envío gratis" vs "Envío incluido" copy.
- [ ] Owner: TikTok business registration (rejected: needs the AEAT census certificate, not the DNI), UTM link in the Instagram bio, live test purchase + refund, rotate the Meta token, 4 photos of the printed Teo book.

---

## 🔥 Active priorities (2026-06-15) — generation pipeline & launch

See **`docs/generation-pipeline.md`** and **`docs/launch-checklist.md`** for full detail.

**Credits:** books use OpenAI gpt-image-2.5 only; fal (path art) topped up 2026-10-27.

- [ ] **Preview ≤ 20-30s to first cover** — streaming preview + early child sheet shipped
      (2026-09-27, docs/generation-pipeline.md "Streaming preview"): measured scene 1 at 35 s,
      cover at 40 s (was 85–125 s). Remaining critical path = cast (8 s) + companion sheet (12 s)
      + cover render (15–19 s). Next levers, biggest first:
      1. Template-level companions: pre-render (and cache per template × companion) the
         companion sheet so it is ready before the plan → cover at ~28–31 s.
      2. Deterministic templated cover shot (child + main companion in the template's world,
         not from the LLM) rendered during the dedication screen → cover visible at ~0–15 s.
      3. ✅ UI shows the first finished image (scene 1 usually beats the cover by ~5 s).
      4. Deploy with the migration runbook in `docs/stack.md` ("Deploy order — creation flow v2").
- [ ] **Creation flow v2 — after the integration (branch `feat/creation-flow-v2`, 2026-09-28):**
      1. ✅ Avatar matrix rendered + wired (950 bases, 2 age bands, eye/freckles/glasses overlays, $24.22).
         Next: deploy the assets before relying on them as face anchors (fetched from NEXT_PUBLIC_SITE_URL).
      2. Photo mode: the Bible still describes the default traits (skin/hair) next to the photo →
         derive the look from the photo (vision call) or ask skin/hair in photo mode, before the flag goes on.
      3. `character_preps` orphans: child sheets of preps never used by a story stay in
         `illustrations/character-preps/` → add a daily cleanup (> 7 days, no referencing story).
      4. Local Supabase round-trip (Docker engine was unresponsive on 2026-09-28): `supabase start`,
         apply the 6 migrations, run prepare → stories → generate with `MOCK_MODE` against it.
      5. `send-preview`: add a per-IP window next to the per-user limit.
- [ ] **Validate** the per-scene character lock + high-res (`FINAL_IMAGE_SCALE`) with a fresh book.
- [ ] **Background final generation + "book ready" email** — run `/complete` async post-purchase
      (tie into the fulfilment cron) and email the customer when the book is finished.
- [ ] Consistency hardening: multi-pose protagonist turnaround sheet generated with the premium
      model; enforce gender from the `gender` field over the name in prose; unify the descriptor
      across architect/screenplay.
- [ ] Launch P0/P1 (from launch-checklist): deploy to prod (activates the cron), go-live envs
      (`STRIPE_ENVIRONMENT=live`, live Stripe keys, `GELATO_FULFILLMENT_MODE=direct`,
      `ILLUSTRATION_PROVIDER`/image-model envs), verify `meapica.shop` in Resend, real order test.

**Done this session:** all 390 path-art images (fal dev, ~$4.68); fulfilment safety-net cron;
preview-timeout fix; cover ref anchoring; QA-skipped flag; two-speed model split; per-scene
character lock; per-stage resolution. (commits 5ebc2f1 → a883d60)

---

## Reach review and low-cost campaign ideas (2026-10-10, proposed, not approved)

Numbers on 2026-10-10: 7 organic posts = 4,559 views, TikTok average watch 1.5-6 s, Instagram 2 followers; TikTok paid
test = 10 € for 38,107 people reached, 166 clicks, 1.56 s average watch, at most 2 stories created that day; site 28 days =
24 GA4 sessions, 58 Search Console impressions; funnel 28 days = 25 stories, 3 checkouts, 0 paid. Reach is cheap; intent is missing.

- [ ] Creator second wave, approved and launched 2026-10-10: 9 emails sent, 3 of 12 Instagram messages sent; send the other 9
  over the next days, create codes on each yes (`docs/outreach/creators-2026-10.md` › Second wave).
- [ ] Paid traffic to the free Reyes letter tool, approved 2026-10-10: TikTok ad created paused and approved by TikTok
  (`docs/stack.md` › Second TikTok ad). Owner: add balance and choose the start date (letter searches rise from mid-November).
- [x] Before the letter ad scales: the Reyes reminder email. BUILT 2026-10-22 on `local` (cron `/api/cron/reyes-reminders`, sends
  17-22 Dec); prod needs migration 20261022120000 first, then the deploy.
- [ ] Catalan version of the letter ad (`/ca/tools/letter-to-the-three-kings`) once the Spanish one shows opt-ins.
- [ ] School AFA/AMPA fundraiser: one code per school, a share of each sale to the AFA, spread through class WhatsApp groups.
- [ ] Giveaway with family-plan accounts where the entry is creating the free preview (not a follow).
- [ ] Meta test optimised on `preview_ready`, replacing TikTok traffic spend (card on file since 2026-10-26; current Meta plan: `docs/ads/promotions-q4-2026.md`).

## Next steps from the paid-ad landings (2026-10-28)

- Deploy (owner's order), then recreate the Meta ads pointing at `/es/l/{slug}?utm_source=meta&…` (a link change needs a new ad).
- Compare `landing_view → cta_click (ad_hero/ad_final) → create_step` per page with `scripts/vercel-funnel.mjs` after a week.
- One variant per new ad (add to `src/lib/ad-landing.ts` + images); consider a short looping clip of the ad instead of the still.

## Black Friday 2026 −20 % (built 2026-11-13, branch `feat/black-friday-20`)

- [ ] Owner, BEFORE the deploy: `STRIPE_KEY=<live key> npx tsx --tsconfig tsconfig.json scripts/stripe-setup-black-friday.mts`
  (creates the 20 % coupon + `BLACKFRIDAY` on live; dry run already clean). Then deploy and buy-check one PDF in live (7,92 €).
- [ ] Gift vouchers −20 % (branch `feat/conversion-fixes`, 2026-11-21): run the setup script on LIVE (creates
  `meapica_black_friday_2026_vouchers`) BEFORE that deploy, then buy-check one PDF card in live (7,92 €) and refund it.
- [ ] Meta: the paused `black-friday` campaign copy («el 2.º a 19,90 €», "never a struck-through price") no longer matches the
  offer: new ads needed (20 % + 2.º a 19,90 €) before activating it. See `docs/ads/promotions-q4-2026.md` § 2.
- [ ] 1 Dec: confirm the revert in production (banner, `/es` prices, JSON-LD, `/feeds/google-merchant.xml` without
  `sale_price`, `/llms.txt`), and that no Black Friday order is missing a creator commission (`creator-commissions.mjs --from 2026-11-13 --to 2026-11-30`).
- [ ] December clean-up (code is inert after 30 Nov): delete the `blackFriday` messages, `SalePrice`/`useBlackFriday` call sites
  and `src/lib/black-friday.ts`, or move its dates for the next campaign.

## Meta promotions Q4 2026 (built 2026-10-26, all PAUSED)

Plan, ids and checklist: `docs/ads/promotions-q4-2026.md`. Five promotions × two ads (A/B on the hook only), 10 €/day each, scheduled to their windows.
- [ ] Owner: raise the Meta spending limit from 300 € to about 450 €/month (Billing hub), or delivery stops mid-promotion in November and December.
- [ ] Deploy Pack Reyes (`src/lib/second-book.ts` + Stripe coupon) and the `reyes` world, then check `/es` banner and `/es/create?template=reyes` in production.
- [ ] Owner: set campaign + both ad sets + both ads ACTIVE for each promotion (Pack Reyes right after its deploy; the others any time before their window).
- [ ] Advent calendar (built 2026-10-27, see product-spec › Advent calendar): apply migration `20261027120000_advent_subscriptions`, deploy, then a live test before 1 Dec: sign up with a real inbox, test the full send locally with `?now=2026-12-05` against a NON-production Supabase + Resend test key (Vercel previews run with NODE_ENV=production, so `?now` is ignored there), then on 1 Dec call `/api/cron/advent?dry_run=1` in production before the first real run; check the PDF attachment, the one-click unsubscribe and the portrait PDF on an account email.
- [ ] Advent follow-ups: a "puerta de hoy" reminder for subscribers who never open; schedule social posts of doors 1, 5, 12, 24 with the reel skill; measure `door_open` → `advent_cta_click` → preview in the growth funnel.
- [x] fal.ai topped up 2026-10-27; `reyes` path art 39/39 (`reyes-c3camelsa-song` needed a hand-crafted prompt: the auto-prompt painted lettering).
- [ ] Day 7 of each promotion (day 4 for Black Friday and Última llamada): read hook rate, CTR and cost per InitiateCheckout, give the winner both budgets, write the result in the plan.
- [ ] Optional: a Catalan pair per promotion (Catalunya + Balears, Catalan copy and narration) once the Spanish read-outs show which hooks win.

## Social performance review (2026-10-19)

Since 3 Oct: TikTok 16 posts 3,847 views (3 followers, avg watch 1.6-5.6 s); Facebook 15 posts 3,836 views, 4 link clicks; Instagram 15 posts
384 views (4 followers); YouTube 12 Shorts 21 views; Pinterest 6 pins live, 0 impressions, 7 failed (spam block). Paid: TikTok 10 € = 166 clicks.
GA4 2 Oct-19 Oct: 37 sessions, 6 from social. Funnel 3-19 Oct: 4 real stories, 4 previews, 1 checkout, 0 paid. Last post 16 Oct: nothing queued.

- [ ] Owner: appeal the Pinterest spam block on meapica.shop and claim the domain (meta tag, then deploy); until then no pin can link.
- [ ] Then schedule the 15 native pins in `docs/social/pinterest/2026-10-19/` (create the 5 boards first), 1-2 a day, Reyes and Christmas first.
- [x] 2026-10-19: queue refilled for 20 Oct-2 Nov: 14 narrated example-book stories (53-62 s, Reyes/Navidad gift angle, 9 es + 5 ca) on TikTok, Instagram and Facebook, all scheduled in Zernio (`schedule.mjs --days=14`). Second batch (2026-10-19): 3-16 Nov, 14 more (46-54 s, under 60 for Facebook Reels; 9 es + 5 ca; companion-told, age-led and Reyes-deadline hooks; captions carry the printed-book Reyes cut-off of 22 Dec and Christmas 10 Dec), scheduled with `--days=28`. Next batch due before 16 Nov; review the first batch's numbers (from 20 Oct) before writing it. Not pushed yet: the cloud routine does not see these posts until `main` has them (harmless, they are already in Zernio).
- [x] 2026-10-19: cookieless first-touch attribution on stories (`stories.attribution`, in-memory capture, no device storage) + per-source split in `growth-funnel.mjs`. Pending: apply migration `20261019120000_story_attribution` to production (`docs/pending-prod-migrations.md`), then deploy.
- [ ] Attribution follow-ups: tag every bio link, post and ad with `utm_source/utm_medium/utm_campaign` (untagged in-app browsers often send no referrer and land as `(direct)`); consider keeping the first touch across reloads only if a clearly exempt way exists (any device storage needs consent, see technical-architecture › Story attribution).
- [ ] Drop the YouTube leg or keep it only for bedtime stories (21 views in 12 Shorts). Since 2026-10-19 posts can name their `platforms`; the 20 Oct-2 Nov batch leaves out YouTube and Pinterest.

## Next steps from the creator programme (2026-10-23)

- [x] 2026-10-23: creator panel UI built from the approved design ("Creador" tab, spend and payout sheets) + the 10 review fixes. Next: new "Mi cuenta" home (account nav pills Inicio / Creador / Colecciones / Pedidos from the same design) and the grandparents wishlist link.
- [ ] Run `scripts/social/backfill-creator-commissions.mjs` (dry run, then `--apply`) right after the migration + seeding, for audience-code orders paid before the deploy.
- [ ] Apply migration `20261023120000_creator_programme` to production, deploy, seed the 16 creators (`scripts/social/seed-creators.mjs`, needs each creator's login email).
- [ ] Accountant: IRPF withholding / invoice requirements for payouts to individual creators; adapt the payout form (e.g. self-invoice PDF) if needed.
- [ ] Email the creator when a commission becomes available and when a payout is marked paid.
- [ ] Monthly creator statement (PDF) and a public creator leaderboard to spark competition between creators.

## Next steps from customer reviews (2026-10-19)

- Create the Trustpilot business profile and set `TRUSTPILOT_REVIEW_URL` in `src/lib/product-facts.ts`.
- Once there are a few reviews: show the average next to the hero price ("4,8 de 5 · 23 opiniones") and on the
  Merchant Center feed (product ratings need a reviews feed or a partner).
- Reply to reviews publicly from the moderation page (owner answer shown under the review).
- Ask for a photo of the child with the book (separate, explicit consent) for the strongest proof.

## Next steps from referral + gift vouchers (2026-10-09)

- [x] 2026-10-10: migration `20261009120000` applied to production before deploy `3253e7e`; `scripts/stripe-setup-catalog.mts` run with the LIVE key (3 voucher Prices + 4 coupons created, re-run dry is clean).
- [ ] One real voucher purchase + redemption in live (owner), then refund the voucher to test the withdrawal path.
- [ ] Revoke a referral reward automatically when the referred order is fully refunded (today: manual).
- [ ] Gift voucher as a physical card/envelope option, and a "send on date" email to the recipient.
- [ ] Referral share card (image) for WhatsApp/Instagram from the library.
- [ ] Have the gestor confirm the voucher VAT treatment (single-purpose) (vouchers never expire since 2026-10-10, owner decision, so validity is no longer a question).

## Next steps from creation flow + cookie bar pass (2026-10-08)

- [ ] Generate one full book in production before the first creator redeems a gift code (last successful generation: 2026-10-01).
- [ ] Collect real reviews from the first buyers and creators (clears the Search Console `review` / `aggregateRating` warnings; `ProductJsonLd` already takes a `reviews` prop).
- [ ] Search Console › Merchant listings: press "Validate fix" (handlingTime / shippingDetails were fixed in `9438c38`).

## Next steps from the SEO + GEO audit (2026-10-09)

Measured: 15 of 88 sitemap URLs indexed (28 "discovered, not indexed", 45 "unknown to Google", none "crawled, not indexed"):
crawl demand on a zero-authority domain, no technical blocker. Head terms are out of reach before Reyes.

- [ ] ~~Request indexing for the money URLs; verify Bing Webmaster~~ (done 2026-10-19: most already indexed, 10 requested; Bing verified + sitemap submitted; see docs/stack.md › Search). Still open, owner: chase the Merchant Center review if still pending on 2026-10-14.
- [ ] Owner: 5-10 real links (Reyes letter tool + Catalan books → Ara Criatures, Sortir amb Nens, Bebés y Más, Serpadres); Trustpilot + Google Business Profile once the first books arrive.
- [x] Code (2026-10-09, not deployed yet): Catalan cluster. New Catalan-only guides `/ca/gifts/tio-de-nadal` and `/ca/personalized-books/in-catalan/by-age`; `/ca/gifts/three-kings` deepened (Patge Reial, cavalcada, tortell) instead of a second Reis page; contextual links to in-catalan / tió / by-age from the Christmas, Reyes, Sant Jordi and age landings, the Reyes tools, in-catalan and every example page. "Libro personalizado para niños" / "llibre personalitzat per a nens" in the `/personalized-books` hub title, H1 and intro, the home meta description and the home "El libro impreso" section (hero subtitle untouched: it is sized to the first phone screen).
- [x] Code (2026-10-09): example pages server-render the cover + every scene as `<img>` with localised alt, plus breadcrumbs, "more examples", related links and the site footer (the compact reader header stays, see product-spec).
- [x] Code (2026-10-23, SEO P0 from GSC, on `local`, not deployed): plural head terms split by page. Home = "cuentos personalizados" / "contes personalitzats" (title, H1, meta, "¿Qué es un cuento personalizado?" section, ages FAQ item); `/personalized-books` = "libros personalizados para niños" (title with the age range, H1, guide ~700 words: words per page by age, Catalan edition, formats, preview); `/gifts` meta leads with "Regalos personalizados para niños" + intro link to the home. Details in `docs/product-spec.md` › Head terms. Next: after deploy, request indexing of `/es`, `/ca`, both hubs; re-read GSC positions for the four queries in 3-4 weeks.
- [x] Code (2026-10-24, SEO P1 from the 2026-10-23 crawl, on `local`, not deployed): Material Symbols names out of the page text (`data-icon` + CSS `::before`, ~26 words per page were indexable; font subset regenerated, it was missing `remove_circle_outline`); footer titles `<p>` instead of H2; meta descriptions of `/about`, `/gift-voucher`, `/blog`, `/examples`, `/legal` (4 locales) at 130-158 chars, long example titles ≤ 60; blog Article JSON-LD image = the `-og.jpg`; 404s without canonical/hreflang (locale layout no longer sets `alternates`). Next: after deploy, re-crawl `/es`, `/ca` and a 404 to confirm; consider whether the repeated FinalCta H2 ("Todo empieza por su nombre.") should stay a heading on secondary pages.
- [ ] Redirect hop: `meapica.shop/` and `www.meapica.shop/` 308 → `meapica.es/` → 308 `/es` (two hops). Both are Vercel domain-level redirects (host only, path kept, so they cannot target `/es`); one hop would need the `.shop` domain redirect removed and `src/middleware.ts` sending the bare root of alias hosts to `/es`. Low priority: 2 hops is fine for Google.
- [ ] Code: de-template `/gifts/*` and `/themes/*` (~55 % shared text between siblings). Not started.
- [x] Code (GEO, 2026-10-19, not deployed yet): `/llms-full.txt`; "Qué es Meapica" facts page `/es/about` + `/ca/about` (sitemap, footer, `/llms.txt`); Person author "Xavier Huix" + `dateModified` in the blog Article JSON-LD and a new Article JSON-LD on the five guides, visible byline on both; explicit AI-bot group in `robots.ts`. Details in `docs/product-spec.md` › GEO pass. (Product JSON-LD on `/compare` and in-catalan: done 2026-10-09.)
- [ ] Reviews in `ProductJsonLd`: skipped, no real review exists (no reviews table, 0 paid orders). Collect them first (post-delivery email asking for a review, Trustpilot/Google profile), then pass genuine ones to `reviews`.
- [ ] ~~Request indexing for `/es/about` and `/ca/about`~~ (requested 2026-10-19). Open: Decide whether the facts page and the FAQ should say plainly that the text and illustrations are made with AI (today only the privacy policy says so; an answer engine asked "¿usa IA?" has nothing on the page to cite).
- [x] Hygiene (2026-10-09): home hero cover has an alt; `/legal` opens with the legal notice, so the H1 matches the title in all four locales.
- [ ] ~~Request indexing for the two new Catalan URLs~~ (both indexed by 2026-10-19). Open: in 3-4 weeks check in Search Console whether `/ca/personalized-books/in-catalan/by-age` competes with `/ca/personalized-books/{band}` (if so, fold it into the hub). Ideas: an es page "regalos para el tió" for Spanish speakers in Catalonia, a `castle` theme page (examples of that world link to the themes hub today), per-example alt texts on the hub card art.

## Next steps from funnel + preview reminders (2026-10-03)

- Owner: apply migration `20261003200655_funnel_and_preview_reminders.sql` to prod, deploy, then `?dry_run=1` the cron.
- ~~Guest previews: the reminder link opens the full preview only in the same browser~~ DONE 2026-11-21: signed "continue your
  book" link (`/continue/<token>`, docs/product-spec.md). Measure: claims (`[stories/claim]` logs) → orders of reminded stories.
- Weekly growth report: email `scripts/growth-funnel.mjs --json` next to the SEO report (Monday launchd job) with week-over-week deltas.
- Meta: optimise campaigns on `preview_ready` (custom conversion) while purchase volume is below ~50/week.
- Measure reminder impact: orders whose story has a `preview_reminders` row with stage ≥ 1 vs. those without (funnel script column).
- Optional double opt-in if a third-party address ever complains (today: single opt-in + unsubscribe in the first email).

## Next steps from accounts & orders block (2026-09-30)
- **Retention for guests who paid** (never auto-purged today): e.g. anonymise child data N months after delivery.
- Verify Resend DKIM covers the `List-Unsubscribe` headers (RFC 8058) after the meapica.shop domain is verified.
- "Pack de 3 cuentos" for the same child (collection discount in business-model.md).
- Admin: refund button + address change before print; customer "change address" request window.
- Newsletter unsubscribe / communication preferences; saved addresses (Stripe collects them each time).
- Reuse `PAID_ORDER_STATUSES` (src/lib/story-purchase.ts) in complete/verify/downloads/pipeline/admin (list still duplicated).
- VeriFactu invoicing (see below) — Stripe credit notes cover refunds meanwhile.

## Next steps from web = print parity (2026-09-30)

- [x] Digital PDF download at trim size (2026-09-30): `renderBookPdf` renders the digital edition (34 pages of 200 mm, no bleed, panorama halves meet at the fold) for the customer PDF, the e-mailed download, the dashboard and the showcase sample; Gelato files keep the bleed (pixel-identical). Check: `scripts/check-pdf-editions.mts`.
- Customer PDFs stored before 2026-09-30 still carry the bleed: re-render them (clear `stories.pdf_url` → the fulfilment run rebuilds) if any customer asks, or backfill once.
- Web map spread: serve the 3840×1920 map (and 2432² pages) through a resized rendition (Supabase image transform) — the viewer downloads print-size art.
- Balanced lines: the web approximates the PDF's measured line breaks with `text-wrap: balance`; shipping the planner's line breaks in `book_plan` would make wraps identical.

## Next steps from showcase v2 (2026-09-30)

- [x] SEO/GEO content pass 2026-10-01: head-term titles/H1, product facts single source (`src/lib/product-facts.ts`), Organization + Product JSON-LD (real covers, 3 offers, shipping, return policy), per-page FAQ + FAQPage on all SEO landings, three-kings/christmas de-cannibalised + order-by cards, honest baptism/first-birthday, `/llms.txt`.
- [ ] **Owner, mid-Nov 2026:** review the Reyes cut-off (22 Dec) against Gelato's official peak dates and the 7–10 business-day promise (decided 2026-10-01: keep until then). Add IG/TikTok URLs to `SOCIAL_PROFILES` once the accounts exist. Google Merchant Center free listings (owner creates account; code adds feed). Contact already switched to hola@meapica.shop (2026-10-01).
- [ ] **HIGH — Next session: platform-wide SEO review** (every public route × 4 locales: titles/meta/OG, hreflang + canonicals, JSON-LD incl. `Offer` VAT flags, sitemap, internal links, Core Web Vitals, the new showcase books on `/examples` + theme pages)
- [ ] Showcase v2 for the remaining 5 worlds (superhero, chef, safari, inventor, candy) with the same rule: production pipeline + page-by-page QA in 4 locales; a `castle` theme SEO page (`THEME_TEMPLATE` has no castle slug yet)
- [x] Pipeline findings from the showcase QA (customer-facing): Done 2026-09-30: U+202F (narrow no-break space) now prints — the embedded fonts gained the glyph (`scripts/patch-font-nnbsp.py`), the web viewer uses the same one
- [x] QA judge rework (2026-09-30): claims from the page text → per-check vision verdicts → pass/fail in code, limb counting on crops, full-res image, extra sheet; the repair prompt no longer re-states the shot action. Labelled set recall 2/12 → 11/12, false alarms 0 → 2/12, judge ~$0.35 → ~$0.67 per book (`docs/generation-pipeline.md` §QA, `scripts/qa-eval/`)
- [x] Prompt article glitches ("The s ardillas", "The el dinosaurio naranja", "casa de the child"): English `label` per cast/world entity + `gender` for people in the Book Plan (`entity-label.ts`); the illustrated moment now reaches the image prompt and the judge
- [ ] QA leftovers: small details on panoramas (a far whale's eye) need a zoomed check; the judge sometimes reads a toy as the character it resembles; the Book Plan can still write physically impossible shots (both hands at the mouth + a toy held to the chest) — a plan-time feasibility check would prevent the render instead of repairing it
- [ ] Admin "publish showcase" action (flag + mirror + translations) instead of scripts

## Next steps from commerce block A (2026-09-28)
- **VeriFactu-compliant invoicing** before the 2027 obligation (Stripe invoices aren't); OSS registration when EU digital sales pass 10 000 €.
- **Title edits after purchase** re-render nothing: block edits once paid or rebuild the PDF.
- [x] 2026-10-23: checkout uses Dashboard-managed payment methods (was card-only). Google Pay turned on and Bizum requested (pending Stripe approval) the same day; PayPal and Revolut Pay still off.

## Next steps from brand system phase 1 (2026-09-30)
Brand spec in `docs/brand.md`; semantic tokens in `globals.css`; primitives in `src/components/ui/`.
- [x] Rebuild the home landing on the brand system (2026-09-30; structure in `docs/product-spec.md` › Home landing). SEO pages / blog in progress.
- [ ] Drop legacy tokens (`cream`, `text-muted`, `footer-*`, `pack-*`, `.texture-overlay`) once no screen uses them.
- [x] Contrast: `--ink-muted: #7a6963` (4.95:1) and `--brand-text: #b94f1f` for orange text; `Eyebrow` kicker, `ChoiceChip` and `Button` secondary use it. Done 2026-09-30: every white label on `bg-brand` is 19 px bold (AA large text); small ones (navbar pill, `sm` buttons, chips, step numbers, badges) use `bg-brand-tint` + `text-brand-text` (docs/brand.md › Colour).
- [x] Global `:focus-visible` rule moved into `@layer base`.
- [ ] Migrate creation components to `src/components/ui` primitives (same classes, less duplication).

## Next steps from landing QA pass (2026-09-30)
- [x] Seasonal banner CLS — DONE 2026-09-30: `Navbar` is now a server wrapper that renders the banner from `spainToday()` into the static/ISR HTML (`[locale]/layout.tsx` revalidates hourly so no marketing page serves a stale season); an inline script after the header publishes `--landing-nav-h` before paint; a dismissed message is hidden before paint via a `<head>` script (localStorage → `html[data-season-dismissed]`) + the banner's own `<style>`, no cookies read (pages stay static). Dev `?now=` reaches the server through middleware (`x-season-now`). CLS with `?now=2026-11-15`: 0.0725 → 0.0049 at 390, 0.0378 → 0.0046 at 1440 (remaining = hero web-font swap, same as off-season).
- [ ] `LiveCover` sizes its title with JS after measuring (tiny in-cover text shift, ~0.002 CLS): switch to container-query units (`cqw`).
- [ ] `BookMockup` serves raw `<img>` (the example's cover + 1600 px spread at ~95–430 css px on desktop): use `next/image` or pass right-sized sources.
- [ ] Catalog filter overlap by design (a 5–8 world shows under "8–12"); consider exclusive buckets by `ageMin` if parents find it confusing.
- [ ] "Envío gratis" (hero) vs "Envío incluido" (closing CTA, FAQ): pick one wording across locales.

## Next steps from favourite-colour palette + name display form (2026-09-30)
- [ ] Data backfill (owner decision): every character created by flow v2 has `favorite_color = '#E53935'` (old silent default, never asked) → those books now print as deliberate red; `UPDATE characters SET favorite_color = NULL WHERE favorite_color = '#E53935'` would give them the neutral palette. Same for lower-case stored names (`formatChildName` backfill).
- [ ] Show the chosen colour live on screen 2 (portrait ring / mini endpaper swatch) so parents see what it does.

## Next steps from brand loader (2026-09-30)
- [x] `BrandLoader` (self-drawing book mark) + `PageLoader` + `Spinner` replace every Material `progress_activity` / CSS-ring spinner; route `loading.tsx` on dashboard, perfil, checkout/success, crear/[storyId], ejemplo/[storyId]. See docs/brand.md › Loader.
- [ ] Replace the raster `BrandIcon` mask (`/images/m-icon-mask.png`) and favicons with a static vector of the same stroke mark (crisper at 16–32 px, one source of truth).
- [ ] Use the drawn mark as the brand moment of the /create "mientras se pinta" screen (draw once, then hand over to the real progress bar) and in the order-confirmation email header (animated SVG/GIF).
- [ ] /create hydration hold (`!hydrated || !prefillReady`) renders an empty screen; consider `PageLoader` after ~300 ms if it is ever slow on real devices.

## Next steps from commerce block B — Gelato (2026-09-28)
- **Real paid print** of one hardcover to validate paper, colour and binding (drafts don't print; ~21 € incl. VAT).
- **Canarias/Ceuta/Melilla** are excluded (decision 2026-09-28) but only enforced after payment (ops alert). Block it before paying: ask the postcode on the paywall, or move to Checkout `ui_mode: custom` with server-side shipping-address validation.
- ~~Reyes page (block D)~~ DONE 2026-09-29 (`/[locale]/christmas-delivery` + site-wide `SeasonalBanner`). Still to do: re-quote Gelato and check its peak-season cut-offs in November, then adjust `DELIVERY_DAYS` / `PEAK_BUFFER_DAYS` (page, banner, FAQ and JSON-LD update automatically).
- **Block D follow-ups (Christmas campaign)**: the Reyes cut-off (22 Dec) leaves ~8 business days to 5 Jan while the written promise is "7-10 días laborables": decide whether to keep 6 buffer days or move to 20 Dec; PDF upgrade-to-print path so late PDF buyers can still get the paper book after Reyes; a Christmas/Reyes story world; Catalan-specific Tió / Nadal angle.
- **Paid express option** for December (Gelato express 5,40-5,76 € península, 4 days to Barcelona).
- Re-send the "shipped" email if the tracking code arrives after the status (today only the dashboard gets it).

## Phase 0: Foundation
> **Status: COMPLETE ✅**

**What we did:**
- [x] Define product vision and positioning ("artesanal digital")
- [x] Define book format, templates, personalization variables
- [x] Define pricing and business model
- [x] Define tech stack (Next.js + Supabase + Vercel + Stripe + Claude + Recraft + Gelato)
- [x] Design UI screens in Stitch (landing + 7-step Story Builder flow)
- [x] Create project documentation

---

## Phase 1: Project Setup & Landing Page
> **Status: COMPLETE ✅** (SEO, email capture, analytics pending for post-launch)

**Deliverables:**
- [x] Initialize Next.js 16 project with TypeScript + Tailwind v4
- [x] Configure Supabase (database, auth, storage, RLS)
- [x] Deploy to Vercel (CI/CD on push)
- [x] Implement landing page with Meapica branding
- [x] i18n: 4 locales (ES default, CA, EN, FR) via next-intl
- [x] Meapica brand identity: BrandLogo + WritingAnimation components
- [ ] Domain registration (meapica.shop)
- [ ] SEO: meta tags, Open Graph, structured data
- [x] Email capture / waitlist (Resend confirmation emails, newsletter_subscribers table, secret access code bypass)
- [ ] Analytics (Vercel Analytics)

---

## Phase 2: Story Builder Flow
> **Status: COMPLETE ✅** (multi-step wizard later **SUPERSEDED by the "El Camino" 3-step flow** — see Creation Flow v2 below)

**Deliverables:**
- [~] Step 1: Mode selection (solo / together) — **SUPERSEDED**: mode removed; flow no longer branches solo/together
- [x] Step 2: Character creation — name, city, age, hair, skin, gender, interests, favorite color + companion + FLUX.2 portrait reveal
- [~] Step 3: Template selection (originally 5, now **10** templates) — **SUPERSEDED**: template is now the path's first fork ("world" beat), not a separate screen
- [~] Step 4 Solo Mode: 3 tabs (Compañero/Atmósfera/El Giro) — **SUPERSEDED** by the branching path (PathBuilder)
- [~] Step 4 Together Mode: 3 sequential visual decision pages — **SUPERSEDED** by the branching path (PathBuilder)
- [x] Dedication message + dynamic per-template endings + back cover preview (now Step 3 of El Camino)
- [x] Generation animation with whimsical progress messages
- [x] Interactive book viewer (page-flip animation + sound) + checkout UI
- [x] User authentication (Supabase Auth: email + Google OAuth + anonymous guest sign-in)
- [x] Guest flow: /create is unprotected; on finish, non-logged users continue seamlessly as guest (anonymous sign-in, no modal). See Phase 2 — Conversion (GuestGate removed for zero-friction creation)
- [x] State persistence in localStorage for guests (usePersistedState hook)
- [x] Creation-flow state: create-store.ts — branching story-tree architecture for all 10 templates
- [x] Supabase schema: profiles, characters, stories, story_illustrations, orders, sagas, illustration_library tables with RLS
- [x] All UI components use useTranslations() — zero hardcoded strings

---

## Phase 3: AI Generation Engine
> **Status: COMPLETE ✅**

**Deliverables:**
- [x] Multi-provider story text generation: Anthropic Claude Sonnet 4 → Groq (Llama 3.3 70B) → Cerebras → Gemini 2.5 Flash
- [x] Prompt engineering: 12-beat narrative arc (opening → spark → threshold → encounter → ally → explore → test → bonds → challenge → darkest → breakthrough → homecoming)
- [x] Story output: 12 scenes × (title + text + image prompt)
- [x] Recraft V3 illustration generation (child_book style, 1024×1024, $0.04/img)
- [x] Character consistency: identical `buildCharacterVisualDescription()` prepended to every image prompt
- [x] Style consistency via Recraft custom style_id seeded from DiceBear avatar
- [x] Illustration library table caches images by description hash (avoids regeneration)
- [x] Generation pipeline: text → 12 illustrations → save to Supabase Storage
- [x] PDF book generation: 32-pages, 4 layout types (full_bleed, text_page, classic, vignette), @react-pdf/renderer
- [x] PDF cached in Supabase Storage (private bucket, user-scoped), served via signed URL
- [x] Children's illustrations private (2026-09-27): `illustrations` bucket private, DB stores object paths, path-based ownership + signed URLs, public `showcase` mirror for marketing (docs/stack.md). **Pending ops:** apply the 3 migrations + run `scripts/publish-showcase.mts` in the documented order
- [ ] Relocate legacy portraits (`portraits/{uuid}/…`) into `portraits/{userId}/…` and drop the legacy-portrait allowance
- [ ] Preview page: re-fetch signed URLs on image error / tab focus after ~50 min (1 h TTL)
- [ ] Admin action "publish/unpublish showcase" that copies/removes the `showcase` mirror (today: manual script)
- [x] `?force=true` param forces PDF regeneration
- [x] Error handling and mock fallback for illustration generation

**Key decisions:**
- Story AI: Claude Sonnet 4 (prod, ~$0.05/story). Auto-detects provider from env vars — no SDK, plain fetch.
- Image AI: **superseded by Phase 3 v2 below** (was Recraft V3 child_book). Recraft kept only as fallback.
- PDF engine: @react-pdf/renderer (Node.js, keeps full stack in one language)

---

## Phase 3 v2: Illustration Engine — FLUX.2 "Visual Bible"
> **Status: COMPLETE ✅ — validated end-to-end in the real app (2026-06)**

Replaced Recraft V3 with **FLUX.2 [flex]** + a whole-world consistency system. Decided by a real benchmark (`artifacts/benchmark`): FLUX.2 beat Recraft on scene coherence **9.8 vs 4.8** and is cheaper ($0.03 vs $0.04/img; flex $0.01). flex chosen over pro after a watercolor A/B — same brand look, holds identity, 3× cheaper, latency negligible.

**What we built:**
- [x] `src/lib/ai/flux2.ts` — FLUX.2 wrapper (flex/pro via `FLUX2_MODEL`), up to **8 reference images/scene**, width/height, async polling. Provider flag `ILLUSTRATION_PROVIDER=flux2`.
- [x] **Visual bible** (`visual-assets.ts`): extraction now covers protagonist + secondary characters + **recurring LOCATIONS + WARDROBE + PROPS** (≤10 frozen reference sheets), not just the protagonist.
- [x] **Avatar = identity base** (`/api/characters/portrait` migrated to FLUX.2): the child's watercolor portrait is generated once, uploaded to Supabase (`portraits/`), saved as `character.avatar_url`, and **anchors the protagonist reference sheet → which anchors every scene**.
- [x] Per-scene multi-ref assembly (`illustrations.ts`): focal char + others + location + props, up to 8 refs (removed the old 2-ref Kontext cap).
- [x] **Reinforced watercolor style** shared suffix (`style.ts`), validated in A/B.
- [x] **QA judge migrated to Gemini 2.5 Flash** (`qa-judge.ts`, ~10× cheaper than gpt-4o), consistency threshold 8.
- [x] **Closed QA loop** (`complete/route.ts`): judge → regenerate failing scenes (with the judge's suggestion folded in) → **re-judge**, cap 2 passes.
- [x] **Parallelism**: concurrency 8 (BFL allows 24). Safe because each scene anchors to frozen sheets, never to another scene — order doesn't affect coherence.
- [x] **Verified end-to-end in the running app**: full 12-scene book + avatar + cover; protagonist, the alien companion, the spaceship-garden location and props all stayed consistent across the whole book.

**Cost/book (flex):** ~$0.34 AI total (was ~$0.53), well under the €1.50 target. Engine swappable to pro via `FLUX2_MODEL`.

**Open follow-ups:**
- [ ] Tighten style uniformity: a couple of scenes lean slightly more "digital" than the painterly ones — push the watercolor suffix weight or add a style-reference sheet.
- [ ] Consider raising the regen cap from 2 → 3 for stubborn scenes (one scene shipped at threshold).
- [ ] Optionally retire Recraft entirely (now only a fallback; no longer on the critical path).
- [ ] Protagonist sheet as a turnaround (front/side + expressions) for even stronger pose consistency.

**Test tooling added:** `scripts/benchmark-illustrations.mjs`, `scripts/test-visual-bible.mjs`, `scripts/complete-test-book.mjs`, `e2e/flux2-fullbook.spec.ts`.

---

## Phase 4: Book Production & Checkout
> **Status: IN PROGRESS 🔄**

**Deliverables:**
- [x] Stripe checkout code (session creation, webhook handler)
- [x] Order management: orders table in Supabase
- [x] Post-purchase confirmation page (`/checkout/success`)
- [x] PDF layout engine complete (32-pages, print-ready)
- [ ] **Stripe API keys configured** (code exists, not activated)
- [ ] Gelato API integration: create order, upload PDF, track status
- [ ] Gelato product configuration (paper weight, binding, cover finish, bleed)
- [ ] Test print run: 3-5 physical books to validate quality
- [ ] Confirmation emails (order placed, printing started, shipped)
- [ ] Tracking number forwarding from Gelato
- [ ] Upsell implementation in checkout: Pack Aventura, digital PDF, extra copy

**Done when:** A test order goes through the full pipeline: checkout → PDF → Gelato → physical book in hand.

---

## Phase 5: Launch
> **Status: NOT STARTED 🔜**

**Pre-launch (before first sale):**
- [ ] Activate Stripe (configure API keys, test end-to-end payment)
- [ ] Complete Gelato integration + test print
- [ ] Unreasonable Hospitality implementation (see below)
- [ ] Final QA on complete flow (20+ test runs)
- [ ] SEO basics: meta tags, Open Graph, structured data
- [ ] Domain registration (meapica.shop)
- [ ] Analytics setup (Vercel Analytics)

**Launch:**
- [ ] Professional photos of printed books (for landing + ads)
  - 2026-10-03: no real photo of a printed book exists in the repo/docs (the `docs/ads/creatives/lifestyle-*` images are AI composites on stock photos, never to be shown as "the real book"). Owner: photograph Teo's printed book (Gelato order 34d619c2: cover, open spread, spine/thickness, in hand) → then add a "Así es el libro impreso" block near the hero and the checkout.
- [ ] Instagram account setup + 10 initial posts
- [ ] 10 beta sales to family/friends (discounted, for feedback)
- [ ] Collect and address feedback
- [x] Ads tracking built (2026-09-30): cookie banner + Meta Pixel + CAPI Purchase + UTMs → Stripe metadata (off until env vars). Creative pack + organic calendar + setup guide in `docs/ads/`
- [ ] **Owner:** create IG/FB/Meta Business/ad account/dataset + TikTok business account (`docs/ads/setup-guide.md` §1), hand over pixel id + CAPI token; then Claude sets env, verifies dedup with a test purchase
- [ ] Produce the first creatives (V1, V2 + A1/A2 static in ES and CA) from `docs/ads/creative-pack.md`; native CA review of the copy
- [ ] Launch marketing campaign: Meta Sales campaign, 2 ad sets (cat_ca / es_es) ≈ 8 €/day; organic IG + TikTok from 2026-10-05 (`docs/ads/organic-calendar.md`)
- [x] TikTok Pixel + Events API live since 2026-10-01 (re-verified 2026-11-18, see "TikTok test campaign" above). UTMs/consent as order columns only if Stripe metadata stops being enough
- [ ] Contact 10 parenting micro-influencers
- [ ] Low-CAC GTM sprint: 20-50 beta families, reaction content, referral codes, local partner outreach, and first SEO gift pages
- [ ] Build a post-purchase referral loop with rewards for both buyer and referred family
- [ ] Pilot one local community launch with nurseries, bookshops, parent associations, or children's event venues
- [ ] Test school/nursery fundraising codes as a low-CAC group acquisition channel
- [ ] Create AI-assisted sample preview content for common names, interests, and gift occasions
- [ ] Remote-only engagement sprint: hire/test a visible social face on a 30-day base + performance trial, launch comment-to-preview content, and qualify micro-influencers with digital previews before sending physical books
- [ ] Evaluate one influencer partner candidate through a 60-90 day earn-in trial before considering equity or advisor upside

**Done when:** 20+ real paying customers. NPS > 50, repeat interest signals.

---

## Phase 6: Scale & Expand (Month 3+)
> **Status: PARTIAL 🔄** (identity + templates done, rest pending)

**Deliverables:**
- [x] **Character identity = FLUX.2 watercolor portrait** — generated once via `/api/characters/portrait`, stored in Supabase `portraits/` bucket, anchors the protagonist reference sheet and every scene. (Note: the previously-planned "custom SVG avatar system" was NEVER built; DiceBear was NOT replaced by SVG avatars — it remains only a legacy URL helper, superseded by the FLUX.2 portrait.)
- [x] New story templates — **expanded from 5 to 10** (space, forest, pirates, dinosaurs, superhero, chef, castle, safari, inventor, candy), each with a branching story-tree
- [ ] Saga system implementation (linear, episodic, progression)
- [ ] English version (USA/UK market)
- [ ] Premium adventure packs with Spanish 3PL
- [x] Creator affiliate codes: `<NAME>10` = 10 % off for the audience + 10 % commission ex-VAT to the creator, monthly report `scripts/social/creator-commissions.mjs` (2026-10-22). Next: payouts table + code saved on orders + auto-applied `/r/<code>` link if the channel sells.
- [ ] SEO blog (10+ articles)
- [ ] Seasonal and template-specific SEO landing pages for high-intent gift searches
- [ ] Retargeting campaigns
- [ ] B2B channel (schools, events, birthdays)
- [ ] Gift cards
- [ ] Mobile PWA optimization
- [ ] QR → AI-narrated audio reading (ElevenLabs)

---

## Unreasonable Hospitality Plan
> **Target: Before first sale**

Inspired by Will Guidara's "Unreasonable Hospitality": the product isn't the book — it's the story the parent tells about the moment their child opened the package. Design for that story.

### Pre-delivery
- [ ] Email from the book's protagonist character to the child after purchase ("Hola Maya, me han dicho que pronto tendrás mi historia...")
- [ ] "Your book is being printed" update email with a preview illustration (Day +2)
- [ ] "It arrives tomorrow" email the day before delivery

### The package
- [ ] Tissue paper with Meapica pattern
- [ ] Wax seal or sticker with the template symbol (rocket, forest, etc.) — the child breaks it themselves
- [ ] Sealed envelope addressed to THE CHILD (not the parent) with a "certificate of uniqueness"
- [ ] Bookmark with a quote from the book + child's name
- [ ] Themed activity sheet (coloring/maze) — print cost ~€0.05
- [ ] "The First Reading Ritual" card: dim the lights, let the child open the envelope alone, read aloud, ask what they'd do as the protagonist

### Inside the book (PDF additions)
- [ ] Child's birthday hidden as an easter egg in one illustration (calendar on wall, shop sign, etc.)
- [ ] Final blank page: "Write the next chapter here" with lines
- [ ] QR code on back cover → AI-narrated audio reading with themed music (post-MVP, ~€20/month ElevenLabs)

### Post-delivery
- [ ] Email Day +5: "Did [name] read it yet? Tell us their reaction." (genuine curiosity, not marketing)
- [ ] Card in package: "Take a photo + tag @meapica" — not asking for a review, asking to be part of the family memory
- [ ] First month: personally message each parent about something beautiful in their child's story (doesn't scale, gets talked about)

**Estimated extra cost per order: ~€0.70. Word-of-mouth value: incalculable.**

---

## SEO, Performance & Conversion Optimization

Initiative to improve organic ranking and landing conversion. Audited 2026-06-02 (technical SEO + CRO + Core Web Vitals).

### Phase 1 — Quick wins
> **Status: COMPLETE ✅**
- [x] `FAQPage` structured data wired on `/legal` (component existed but was never rendered) → enables FAQ rich results
- [x] `next/image` migration for BookCollection covers/templates (was raw `<img>`) → automatic WebP/AVIF + zero CLS via `aspect-3/4` containers
- [x] `images.formats: ["image/avif","image/webp"]` in `next.config.ts`
- [x] Hero price anchor ("Desde 34,90 €" + "libro impreso + versión digital incluida"), locale-aware via `Intl.NumberFormat`
- [x] Primary CTA unified to "Crear mi cuento" across hero + navbar (was "Personalizar libro físico")
- [x] `<link rel="preconnect">` for Google Fonts (reduces Material Symbols render-blocking)
- [x] `ProductJsonLd` extended with optional `reviews` param (AggregateRating + Review) — **infra ready, intentionally NOT populated** (see Decision #11)

### Phase 2 — Conversion
- [x] **Remove GuestGate entirely** — no signup wall ever. Non-logged users continue seamlessly as guest (anonymous session) on finish; account becomes optional, to be offered post-purchase. (`crear/page.tsx` `handleFinish`; `GuestGate.tsx` now orphaned, kept for possible post-purchase reuse)
- [x] FAQ accordion on landing (`FaqSection`, native `<details>`, reuses `legal.faq` copy) — between Testimonials and final offer
- [x] Mobile sticky CTA (`MobileStickyCta`, `md:hidden` pinned pill) — global on landing + SEO pages
- [ ] Social proof with scale ("+X familias · 4,8★") once real reviews exist
- [x] Seasonal banner (1 Nov – 5 Jan, dismissible) + `/christmas-delivery` "¿Llega a tiempo para Reyes?" page — block D, 2026-09-29; cut-offs from `src/lib/shipping.ts`
- [ ] Post-purchase account offer (claim/save anonymous order → permanent account via `supabase.auth.updateUser`)

**Launch access (decided, NOT yet applied to prod):** open from day one — `WAITLIST_MODE=false` in Vercel prod + remove gate. Already off in local `.env.local`. Prod flip pending user go-live signal.

### Phase 3 — Programmatic SEO
> **Status: COMPLETE ✅** (v2: 19 landing pages × 4 locales = 76 indexable URLs + 3 hubs + blog)

English slugs (global URL convention). Config-driven registry `src/lib/seo-landing.ts` → one shared `SeoLandingPage` component → 3 thin routes. Unique localized copy per page in `seo` message namespace (es/ca/en/fr), written to avoid duplicate content. No fabricated stats/reviews.

- [x] **Gift occasion pages** `/gifts/[occasion]`: three-kings, sant-jordi, birthday, communion, christmas, **baptism, end-of-school, name-day, graduation, first-birthday** (10 total)
- [x] **Age pages** `/personalized-books/[age]`: 2-4, 5-7, 8-12 (featured templates auto-filtered by age overlap)
- [x] **Theme pages** `/themes/[theme]`: dinosaurs, space, pirates, superheroes, magic-forest, safari (CTA prefills `/create?template=…&from=seo`; featured = main template + tag-related)
- [x] Per-page metadata: `absolute` title, description, canonical, hreflang alternates (4 locales + x-default), OpenGraph
- [x] Structured data: `BreadcrumbJsonLd` + `ProductJsonLd` per page
- [x] Internal linking: related-pages cross-links on every SEO page + global footer block (gift occasions + age ranges)
- [x] **Hub/index pages** `/gifts`, `/themes`, `/personalized-books` (`HubPage` component): head-term targeting, card grid to all sub-pages, `ItemList` + breadcrumb schema. Footer headings link to hubs. Fixes prior 404 on base paths.
- [x] 3-level breadcrumbs on sub-pages (Home → Hub → Page) + sub→hub internal links
- [x] Sitemap: 56 sub-page URLs + 3 hubs × 4 locales, with alternates
- [x] Unique copy ×4 locales (generated via 4 parallel subagents, brand voice consistent, reviewed)
- [x] **Per-page dynamic OG images** (`next/og`): shared `seoOgImage` renderer + 6 `opengraph-image.tsx` (3 sub-page types + 3 hubs). Eyebrow (occasion/theme/age label) + H1 headline + brand, localized ×4. Overrides the home OG per segment.

### Phase 3b — Editorial blog (Supabase CMS)
> **Status: COMPLETE ✅** (v1: 6 articles × es/ca = 12 posts)

Quality-first editorial, NOT mass auto-generation (avoids Google scaled-content-abuse penalty).

- [x] `blog_posts` table in Supabase (RLS: public read `published` only; writes service-role only). Additive migration `create_blog_posts`.
- [x] `src/lib/blog.ts` — untyped client read helpers (`getPublishedPosts`, `getPost`, `getLocalesForSlug`, `getAllPublishedPostRefs`)
- [x] `/blog` index + `/blog/[slug]` post (markdown via `marked`, `.prose-article` styles in globals.css). `Article` + `BreadcrumbList` schema, reading time, author.
- [x] 6 articles es+ca (English shared slugs), AI-drafted + reviewed, genuinely useful; each funnels to its related SEO page + `/create`.
- [x] Sitemap (index + posts, alternates per published locale) + footer Blog link.
- [x] **Cover images** — 6 on-brand watercolor illustrations (Recraft V3 `digital_illustration`, 1536×1024), generated + self-hosted in Supabase Storage `illustrations/blog/{slug}.png`, one per slug (shared es/ca). Shown on index cards + post hero + used in OG.
- [ ] Future: admin editor UI (`/admin/blog`), per-post OG images, en/fr translations, more articles. (Note: regenerate Sant Jordi cover — minor AI text artifact.)

### Phase 3 — remaining
- [x] **Showcase/examples index `/examples`** (`src/lib/showcase.ts` + page): lists real showcase books (locale-filtered, cover from first illustration), `CollectionPage` + `ItemList` + breadcrumb schema, in sitemap + footer link. Reuses `bookCollection` card i18n.
- [ ] Future: expand themes to all 10 templates, ISR/static optimization

---

## Creation Flow v2 — "El Camino" (choose-your-own-adventure path)
> **Status: v1 BUILT ✅** (path UX + flow rewire; full create→generate E2E pending user walkthrough)

Replaced the old "mode → template → 3 decision knobs" with a single vertical **path builder**: same on mobile & desktop, decisions chained step by step like a gamebook.

- [x] Flow reduced 5 → 3 steps: **1 Character · 2 Path · 3 Dedication**. Mode (solo/juntos) removed (`INITIAL_STATE.mode` defaults `"solo"` to keep payload valid).
- [x] `PathBuilder.tsx` — vertical trail of resolved milestones (tappable to edit) + active beat with illustrated options. Beats: **world** (1st fork = template choice, ranked by `getRecommendedTemplates`) → encounter → companion → challenge → time → setting.
- [x] `getTemplateBeats` / `beatDecisionField` helpers in `create-store`. Reuses existing decision/atmosphere data + i18n (`data.templates.{id}.*`). **Generation backend untouched** (payload = same `selectedTemplate` + `decisions`).
- [x] Downward chapter transition (`beat-animate-in` slide-up + `scrollIntoView`) replacing horizontal book-flip within the path.
- [x] Orchestrator rewired (`create/page.tsx`): step remap, portrait → path, catalog/SEO prefill land on character (world pre-answered if template passed).
- [x] Verified: PathBuilder walk (world → ch1 → ch2) mobile + desktop, `tsc` clean, titles/questions/options localized.
- [x] **Full E2E walk (mock mode):** `e2e/qa-walkthrough.spec.ts` — character → portrait → path → dedication → preview, desktop (1440×900) + mobile (390×844), screenshots per phase, zero console errors. Run on every flow change.
- [x] **Quality pass (2026-06-10):** picsum placeholder option images replaced with themed gradient+icon cards (`OptionVisual` in PathBuilder; `icon` field added to `TreeOption` + 39 space-tree options); end-of-path celebration state (recap chips + `crear.path.complete*` i18n ×4 locales); rotating portrait-generation status messages (`crear.portraitReveal.step1-4` ×4); mobile preview flipbook fixed (forced portrait sizing measured from container + 3D tilt/spine disabled <768px); landing showcase 400s fixed (4 mock-tainted stories unflagged in DB + `/api/showcase` filters `/illustrations/mock/` URLs).
- [~] **Illustrated option art:** real FLUX.2 watercolor art per space-tree option (39 imgs, character-neutral scenes) → `public/images/path/space/{imageSeed}.webp` + `art-manifest.ts`; PathBuilder falls back to gradient+icon when art missing. Legacy (non-tree) templates still icon-only.
- [x] **Cleanup debt:** orphaned `Step1ModeSelection`, `Step3AdventureSelection`, `Step4Decisions/Solo/Juntos` deleted + i18n `crear.step1/step3/step4` removed (×4 locales). `GuestGate` intentionally kept for post-purchase account-claim reuse.
- [ ] **BLOCKED (BFL credits):** remaining 17/39 space path-art images — top up at dashboard.bfl.ai, then `node scripts/generate-path-art.mjs` (resumable; rewrites `art-manifest.ts`).
- [x] **Space tree EN/FR translations** (2026-06-11): all 13 questions + 39×3 option texts now es/ca/en/fr (EN/FR users previously saw Spanish fallbacks in tree mode). Verified in-browser on /en/create.
- [x] **Forest story tree** (2026-06-11): `src/lib/story-trees/forest.ts` — 14 nodes / 39 options / 4 locales / icons, registered in `STORY_TREES`. Branches: dragon (Brasa's lost flame), chest (flower-key hunt), door (Whisper Garden colors). `validateTree` clean, browser-verified ES. Art prompts ready in `generate-path-art.mjs` (39 forest entries, `--manifest-only` flag added; manifest now rescans disk, idempotent).
- [x] **e2e specs updated** to the new completion CTA ("Escribir la dedicatoria"); full mock-safe suite (fullflow, branching, dedication, path2, recommend, qa-walkthrough) 10/10 green serial.
- [x] **`e2e/all-trees.spec.ts`** (2026-06-12): walks all 10 template paths to completion, asserts celebration CTA + zero console errors. 10/10 green.
- [x] **Locale sweep** (2026-06-12): ca/forest, en/pirates, fr/candy walked in-browser — paths complete, no raw i18n keys or `{name}` placeholders leaked, 0 console errors. Tree mode verified in all 4 locales.
- [x] **Edge-case QA, character step** (2026-06-12): 50-char name cap aligned client/server, XSS rendered escaped (React), blank-name Next disabled, emojis deliberately allowed. No defects.
- [x] **Tree chunk failure fallback** (2026-06-12): if a tree chunk fails to load (offline/deploy skew), PathBuilder logs and falls back to the legacy flat-decision flow instead of spinning forever — legacy code retained as the resilience path.
- [x] **WebKit (Safari) sweep** (2026-06-12): full creation flow on WebKit mobile 390px — character → portrait → space path with art → celebration → dedication → preview, 0 console errors, flipbook cover centered. Safari engine verified.
- [x] **"Book is born" reveal** (2026-06-12): one-shot full-screen moment on first preview load after generation — cover scales in with glow + gold sparkles + "¡El cuento de {name} está listo!" (`BookRevealOverlay`, sessionStorage flag set by /generate, tap-to-skip, auto-dismiss ~3.4s, no replay on reload, prefers-reduced-motion respected, 4 locales). Verified e2e.
- [x] **PDF deliverable verified** (2026-06-12, mock): full flow → dev unlock → `/api/stories/{id}/pdf` returns valid 32-page 1.9MB PDF — branded cover, themed endpapers, dedication title page, chapter spreads. Print-layout sound; real watercolor art lands automatically once credits allow real generation.
- [x] **Dinosaurs + pirates story trees** (2026-06-12): same shape as forest (14 nodes / 39 options / 4 locales / icons each), `validateTree` clean, registered, browser-verified, suite 10/10.
- [x] **Superhero + chef + castle story trees** (2026-06-12): same shape/quality bar, descs child-free for auto art prompts. Registered, browser spot-checked (3/3 complete, 0 console errors), suite 10/10. **7 of 10 templates now branch; safari/inventor/candy in progress.**
- [x] **Real-mode pipeline verified** (2026-06-12, MOCK_MODE=false locally): story TEXT generates via OpenAI; tree narratives reach the real story (visual-asset refs built for "Brasa", "Enchanted Forest", "Girona Street"); visual-ref failures non-fatal; scene-illustration billing errors fail loud by design (whole generation aborts at ~85% with error screen).
- [x] **All 10 story trees authored + registered** (2026-06-12): space, forest, dinosaurs, pirates, superhero, chef, castle, safari, inventor, candy — each 14 nodes / 39 options / 4 locales / icons, `validateTree` clean, 390 unique seeds, browser spot-checked, suite 10/10. **Every template now has true branching.**
- [~] **Path-art coverage 120/390** (real cost ≈ $0.10/img at flux-2-flex 1408×960, not the $0.03 first estimated): space 39/39, forest 39/39, dinosaurs 39/39, pirates 3/39, other 6 templates 0/39. Manifest idempotent; uncovered options use the gradient+icon fallback. Remaining 270 images ≈ $27 — rerun `node scripts/generate-path-art.mjs` after next top-up (resumable).
- [x] **Tree data lazy-loaded** (2026-06-12): `story-trees/loaders.ts` — PathBuilder dynamically imports only the selected template's tree as its own chunk (~600KB source kept out of the /create client bundle); quiet hold state while the chunk lands; mid-path draft restore replays `treePath` once the tree arrives. Server generator keeps the static `index.ts`. Verified: 21/21 e2e green incl. mid-path reload restore.
- [ ] Future: per-world atmosphere framing, option art for legacy decision/atmosphere beats (legacy flow now dead in practice — all 10 templates branch; consider removing legacy beats code after a deprecation pass).

**Tooling note:** `@playwright/test` added as devDependency for E2E verification (per global CLAUDE.md convention).

---

## Decision Log

| # | Decision | Status | Resolution |
|---|----------|--------|------------|
| 1 | Domain name | PENDING | meapica.shop (not yet registered) |
| 2 | Step 4 variants | DONE | Variant A (Juntos) + Variant C (Solo) |
| 3 | Auth method | DONE | Supabase Auth: passwordless email (link + 6-digit code) + Google + anonymous guests linked by email (2026-09-30) |
| 4 | Story AI provider | DONE | Claude Sonnet 4 (prod), Groq/Cerebras/Gemini (dev) |
| 5 | Image AI provider | DONE | **FLUX.2 [flex]** ($0.01/img) via `ILLUSTRATION_PROVIDER=flux2`; Recraft V3 = fallback. Decided by benchmark (coherence 9.8 vs 4.8). See Phase 3 v2. |
| 6 | Character + world consistency | DONE | **Visual bible**: frozen FLUX.2 reference sheets for protagonist + secondary chars + locations + wardrobe + props, fed (≤8) per scene; avatar anchors the protagonist sheet. Recraft style_id retired from the FLUX path. |
| 12 | Illustration QA judge | DONE | Gemini 2.5 Flash (vision), closed loop with re-judge + cap-2 regen; replaced gpt-4o |
| 7 | PDF engine | DONE | @react-pdf/renderer (Node.js) |
| 8 | Gelato product specs | PENDING | Paper weight, binding, finish TBD |
| 9 | i18n strategy | DONE | next-intl, 4 locales (ES/CA/EN/FR) from day 1 |
| 10 | Pre-launch waitlist | DONE | Resend emails + Supabase newsletter_subscribers + secret access code bypass |
| 11 | Review/AggregateRating schema | BLOCKED | Infra ready in `ProductJsonLd`, but NOT populated: emitting markup with placeholder testimonials violates Google policy + EU/Spanish fake-review law. Activate only with real, verifiable reviews post-launch. |

---

## Current Focus

**Next actions:**
- **Commit + deploy the FLUX.2 visual-bible illustration engine (Phase 3 v2)** — validated end-to-end; set prod env `ILLUSTRATION_PROVIDER=flux2`, `FLUX2_MODEL=flux-2-flex`, `GOOGLE_API_KEY` (QA judge), `BFL_API_KEY`.
- Configure `meapica.shop` DNS records in Resend for branded waitlist confirmation emails (currently using `constrack.pro` as temporary sender domain)
- Add Vercel production env vars: `WAITLIST_MODE`, `WAITLIST_ACCESS_CODE`, `RESEND_API_KEY`
- Analytics/tracking for waitlist conversions (signup funnel, email open rates)
- Social sharing from waitlist (refer-a-friend mechanism to boost organic signups)
- Prepare the first low-CAC GTM sprint: beta families, reaction capture, manual referral codes, local partner list, and high-intent SEO pages
- Prepare a remote-only creator/content system so the founder can generate engagement from the computer without handling physical logistics
- Disable waitlist mode when ready to launch (set `WAITLIST_MODE=false`)
- Phase 4 — Activate Stripe + Gelato integration. First physical test book.

## Next (from 2026-09-27 overhaul)
- [x] **Phase 2 — creation flow UI (6 screens), 2026-09-27:** Nombre + live cover → Protagonista (trait grid + sticky portrait, photo tab behind flag, background character prep) → Aventura (world + 3 tree chapters on one screen) → Dedicatoria while the preview is painted (real `preview_progress`) → Su libro (checklist chips, in-place sheets) → Formato + pago (VAT next to prices, optional "Envíame la preview"). See `creation-flow-v2.md`.
- Integrated 2026-09-28 (`feat/creation-flow-v2`): real `WatercolorAvatar` (vector fallback until the matrix is rendered), `glasses`/`freckles`/`characterPrepId`/`avatarAssetPath` persisted by `POST /api/stories`, signed `preview_progress`, first image shown as soon as it lands. Pending: see "Creation flow v2 — after the integration" above.
- ~~"Envíame la preview" works on the same browser only~~ DONE 2026-11-21 (claim link, see product-spec › "Continue your book" link).
- Arrow-key navigation inside the trait/world/chapter radiogroups (today: Tab + Enter/Space).
- Print QA follow-ups (full-book review 2026-09-28): ~~back-cover synopsis runs over the child's face~~ (done 2026-09-29: paper back cover with arch vignette); scene titles printed twice on 8/12 spreads (art + text page); keepsake colophon (title, child, date, "Impreso en Europa"); paragraph spacing inconsistent (blank line vs single break from the LLM); PDF declared 1.3 while using transparency; legibility of long white text over bright panorama art (age 10-12).
- Print polish: "about the reader" page design, panorama upscale to 300 dpi. (Illustrated adventure map + search-and-find game on pp. 28–29 shipped 2026-09-28.)
- Adventure map follow-ups: fold compliance of the map (the model tends to centre the largest landmark on the gutter — try a narrower panel for ages 2–6 or a two-half layout brief); picture thumbnails next to each item for 2–4 pre-readers (crop from the map via the QA figure locator); show the map in the web viewer / preview as a teaser.
- **Phase 3 — sales:** analytics (GA4 + Meta pixel + funnel events); guarantee; −20% on 2+ books; Reyes positioning (cutoff ~29 Dec) + gift card; "Pedir a los abuelos" WhatsApp payment link; AMPA/school class orders; 3 real orders for photos.

## SEO/GEO wave 2 (from the 2026-10-01 audit)
- ~~Free Reyes tools (es/ca): printable "Carta a los Reyes" with the child's portrait, "Respuesta de los Reyes"~~ BUILT 2026-10-02 on `local` (`/tools`, docs/product-spec.md › Free Reyes printables); deploy before 25 Oct + IndexNow ping.
- Next for the tools: **colouring page** (the child's portrait as line art from the avatar matrix, A4); ~~the **Reyes reminder email**~~ BUILT 2026-10-22 on `local` (cron `/api/cron/reyes-reminders`, 17-22 Dec, docs/product-spec.md › Free Reyes printables; migration 20261022120000 pending in prod); add a link to `/tools` inside the Reyes blog posts (es/ca, DB content); pitch to "plantillas carta Reyes" roundups early Nov.
- Merchant Center product feed + ChatGPT merchant feed; Bing Webmaster (verified + sitemap 2026-10-19) + run `node scripts/indexnow-ping.mjs` after each deploy.
- ~~Honest dated `/compare` (es/ca), Catalan-native landing `/personalized-books/in-catalan` (es/ca), likeness page `/personalized-books/looks-like-your-child` (4 locales)~~ BUILT 2026-10-02 on `local` (docs/product-spec.md › Guide pages); deploy + IndexNow ping.
- Guide follow-ups: re-check every `/compare` fact each quarter and before Black Friday (prices move with promos; Hurra Héroes was mid-renovation, Micuento offline on 2026-10-02 — re-add it if it comes back); en/fr `/compare` only if we ever ship outside Spain; link `/personalized-books/in-catalan` from the Sant Jordi page body and the Catalan blog posts.
- Catalan cover placeholder: with no name typed, `LiveCover` / `FinalCta` render "L'aventura de el seu nom" on every ca page (should read e.g. "L'aventura del teu fill" or show a sample name with its article, "la Noa"); also `LiveCover` has no Catalan personal article for real names ("L'aventura de Noa" → "de la Noa").
- New pages still open: `/personalized-books/with-photo` (only once photo upload is on), per-age pages 2–10, `/themes/castle|chef|inventor|candy`, `/gifts/grandchildren`.
- ~~Server-render `/examples/[id]` story text and make it indexable~~ DONE 2026-10-03 on `local` (`/examples/{slug}`, 308 from UUID URLs, sitemap + hreflang, Book JSON-LD). Still open: name pages only for names with a real book.
- SEO audit fixes 2026-10-03 on `local` (deploy + IndexNow ping, then GSC: request indexing of the 20 example URLs): Product JSON-LD on every gifts/ages/themes landing, root `/` 308 → `/es`, localized og:image:alt, `/legal` og:image, blog index Blog JSON-LD, robots `Host:` removed, fr meta descriptions ≤ 160, client messages −46 KB, icon font no longer preloaded.
- Mobile LCP follow-up (lab 4–7 s, field unknown): the LCP is the hero cover, already preloaded with high priority; Lighthouse attributes the delay to JS hydration CPU (react-dom + the landing's client components, ~300 KB JS). Next lever: fewer/lighter client components on the home (Hero, BookCollection, HowItWorks are all client), not more preload hints. Also: the home loads the Noa cover three times (`w=384` preload, `w=640`, and the raw `cover.webp`), worth deduplicating.
- Off-site GEO: Christmas gift-guide pitches (Webedia, El País Escaparate, Ara Criatures, Serpadres), Trustpilot/Google profile with honest post-delivery review request, YouTube flip-throughs, Pinterest; Awin affiliate programme.
- ~~Vercel › Domains: www.meapica.shop → apex 308~~ DONE 2026-10-01. Deployed wave 1 (main e7670ee+), IndexNow pinged (118 URLs), GA4 verified live after consent.
- Sant Jordi (23 Apr) Catalan push: classroom kit in Jan, school/AMPA outreach Feb–Mar.

## Social and creators: next steps (added 2026-10-08)

- Monday 12 Oct: read `docs/social/scoreboard.md` (opening test 9 Oct against 5 Oct; voiced against silent reels) and decide Sunday 18.
- Creators: all ten contacted on 6 to 8 Oct; on a yes, send their `REGALO-…` code and ask for the video of the child opening the book with permission to repost.
- Halloween reel ("un cuento sin sustos") for the last week of October; a full 4 to 6 s corporate closing for sales and ad videos.
- English and French example editions still call the hero Martí (decide: Martin); Higgsfield console offers up to 75 % off on three models (not activated).
- Investigate why Instagram and Facebook reach collapsed (first reading after the Spanish-only week).

## Repeat-purchase plan (owner decisions 2026-10-23)
Design canvas: https://claude.ai/artifact/Epbcy1FwfVM2HLugAiynVo (account home, saga, creator panel, spend ×2, payout, strategy board).
- [ ] Before Reyes: creator panel (in progress), new "Mi cuenta" home (next moment per child, collection shelf, season edition, sibling nudge, balance & gifts), grandparents wishlist link (family gifts the next book via gift vouchers), Reyes edition (story only orderable until 6 Jan): LIVE since 2026-10-27, commit 982f9e9 (world `reyes` "Paje Real por una Noche", gated by `isTemplateAvailable`, fixed Three Kings looks; docs/product-spec.md › Seasonal worlds). Path art 39/39 (2026-10-27). Pending: bump `availableUntil` each season; optional explicit "no llega para Reyes" line on 6 Jan.
- [ ] January: numbered sagas (5 volumes, recurring companion, continuous spine art); next volume at -15 % (hardcover 42,42 € IVA incluido); sibling discount; first creator-exclusive saga.
- [ ] April: Sant Jordi edition (1-23 April).
- [ ] With repeat data: Club Meapica subscription. Checkout upsells: extra copy for grandparents, 2-volume pack.
- Metrics: % orders from returning customers, books per family at 90 days, average order value.
## Painting screen + preview follow-ups (2026-11-16)

- **Decided 2026-11-16 (owner): reuse.** The final book must keep the approved preview cover + scenes 1-3 (upscaled to print size) and paint only the other 9 in the same look. Today `final-book.ts` repaints everything from new sheets, so the drawings change after purchase. Open questions: upscaler (1024² medium → 2432² / cover 2672×2912), and making scenes 4-12 match the preview sheets' style.
- `BookRevealOverlay` still shows the bare cover art (no title): make it the same printed-book mockup as the painting screen.
- Cover cross-fade in `CoverFace` when the painted art replaces the plain board.


## Second print supplier, backup to Gelato (researched 2026-12-08)

Trigger: from 01-02/12/2026 both Spanish Gelato facilities (0d9e7387, 5c163013) stopped shipping, 22 orders stuck in production. Research only, nothing integrated.

| Supplier | API + webhooks | Spec fit (200x200, 30 pp, 170 gsm silk) | 1 copy + shipping ES (ex VAT) | Notes |
|---|---|---|---|---|
| Gelato (current) | yes | exact | soft ~17,15 € / hard ~19,40 € | 3-5 days normally |
| Peecho (Prodigi Group) | yes, test env | 210x210; soft 150 gsm silk, hard 200 gsm gloss | soft 18,06 € / hard 19,74 € | 4-6 d production; Trustpilot 3.1, weak support; EU plant not verified |
| Cloudprinter | yes, CloudSignal | 21x21 hard verified; soft + 170 gsm not verified | no public prices (free account) | broker, ES in network; 3-4 d production |
| Lulu Print API | yes, sandbox | 8.5x8.5" only; soft min 32 pp; ~118 gsm | soft ~17,56 € / hard ~23,72 € (Mail) | Mail to ES 12-14 days, too slow |
| Spanish printers (Podiprint, Pixartprinting, Bubok, Ulzama) | none public | none verified for 1-copy square hardcover | not public | Pixart prints in Italy; Podiprint needs Bibliolink check |

Next: in January order 1 sample each of Peecho (no account needed) and Cloudprinter (free account, price check 21x21) to Barcelona, compare paper and real delivery time, then add a supplier fallback in the fulfil cron when a Gelato facility ships nothing for 2 working days. Also: the printed Christmas cut-off (`src/lib/shipping.ts`, 8 + 6 buffer days → 10-12) assumes a working Gelato.
- January 2027: delete the 2026 entries in `CUTOFF_OVERRIDES` and `DELIVERY_WINDOW_OVERRIDES` (`src/lib/shipping.ts`) and their assertions in `shipping.check.mjs`, `second-book.check.mjs`, `fulfilment/logic.check.mjs`, `check-preview-reminders.mts`, `e2e/paywall.spec.ts`.
- Before next season (owner): Gelato's peak lead time in Dec 2026 reached 7 Jan for orders from 14 Dec. Re-check the Reyes cut-off formula (22 Dec) against the printer's live estimate before promising it again; consider reading Gelato's quote (`shipment.maxDeliveryDate`) at checkout instead of a fixed formula.

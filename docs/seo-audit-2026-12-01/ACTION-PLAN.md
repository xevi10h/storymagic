# meapica.es: SEO audit and action plan (2026-12-01)

Read-only audit with the Claude SEO plugin v2.7.1 (methodology), 160 crawled pages (complete), GSC 03-11 to 01-12. Nothing was changed on the site or repo. Detail per area in `findings/`, ready-to-paste fixes in `fixes/`.

## Verdict

Score ~72/100 (performance not measured: PageSpeed key returned 403). The site is technically clean: crawl, sitemap, hreflang, redirects, VAT markup and server rendering are all correct. The problem is not technical. Google organic is near zero because Meapica has no authority (positions 35-80 on head terms, 1 non-brand click in 28 days) and almost no presence outside its own site.

| Area | Score |
|---|---|
| Technical | 82 |
| Sitemap | 88 |
| Content + on-page | 68 |
| Schema | 72 |
| E-commerce | 66 |
| AI search (GEO) | 62 |
| Agent readiness | 78 |
| Keyword/content gaps | 45 |
| Performance | not measured |

## A. Bugs to fix now (not SEO experiments, they do not affect the 08-12 reading)

1. **JSON-LD price ≠ visible price on 46 pages (High).** Screen shows 27,92 / 39,92 / 7,92 € (−20 % until 22-12). JSON-LD says 34.90 / 49.90 / 9.90. Feed says 27.92. Only the home passes the offer flag. Risk: Merchant Center price-mismatch disapproval in peak season. Fix: `ProductJsonLd` in `src/components/seo/JsonLd.tsx` derives the sale itself (add `priceValidUntil` 2026-12-22). Block in `fixes/01-product-sale-offers-landing-pages.jsonld`.
2. **Wrong deadline on edition cards (Medium, conversion + consumer law).** Cards say "Se puede pedir hasta el 6 de enero". Real cutoffs: 10-12 (Nochebuena), 22-12 (Reyes). Fix: `seo.gifts.*.edition*.until` in `src/messages/*.json`.
3. **Gift-card button without "IVA incluido" (Low).** "Comprar tarjeta regalo · 39,92 €", `src/messages/es.json` line 3612. The only price of 901 without the VAT note.
4. **Markup says "incluye PDF" (TO CONFIRM).** Merchant disapproved e-books on 21-11. Check Merchant Center and remove if still disapproved.

## B. Quick wins before Reyes (Days 1-7)

5. **Catalan market is open (High).** "contes personalitzats" has no shops in results. /ca pages already sit at positions 5-10 with no clicks (`/ca/gifts/christmas` 9.7, `/ca/tools/letter-to-the-three-kings` 7.2). Rewrite /ca titles and metas (rows in `fixes/04-titles-and-descriptions.csv`), link them from the letter tool.
6. **Christmas page-type mismatch (High).** "cuento personalizado de navidad para regalar" shows stories to read. `/es/gifts/christmas` is a product page. Add a readable story excerpt. Do it before 10-12.
7. **`/es/compare` retitle (Medium).** Add "alternativas a Mumablue" to title/H1. Today 0 impressions.
8. **Hero image lazy-loaded on 21 pages (Medium).** `/es/gifts`, `/es/advent`, etc. Set `priority` on the hero `next/image`.

## C. Strategic (Weeks 2-8)

9. **Off-site presence (High, the real bottleneck).** WebSearch proxy: Meapica in 0/13 baseline queries (ChatGPT baseline 3/13). Competitors cited: Mumablue, LudoBooks, Tadagift, Valemoon, Trastobooks, Wonderbly. No Trustpilot (pending since Oct, manual signup), no LinkedIn, Facebook 12 followers. Actions: real reviews, get into the roundup articles that already cite competitors, add profiles to `sameAs`.
10. **Thin/duplicate landings (High).** 10 `/gifts/*` pages overlap ~52 %, 6 `/themes/*` ~49 %, ~150 unique words each. Add 300+ unique words to the 4-5 with real demand, fold or noindex the rest.
11. **Proof of real books (Medium).** No reviews or photos of printed books anywhere. Use the Noa/Leo showcase books.
12. **Blog dates (Low).** 6 posts share one `datePublished`, no visible date.
13. **Product markup on `/about` and `/compare` (Medium).** Remove; give Product nodes `@id` and theme-specific name/sku.

## D. Low / housekeeping
- Sitemap `lastmod` only on 32/96 URLs, newest 27-10.
- `llms.txt` uses "Label: url" instead of Markdown links (`src/app/llms.txt/route.ts`).
- Security headers missing (CSP, nosniff, Referrer-Policy).
- Thin hubs: `/examples` 125 words, `/themes` 184, `/advent` 250. `/advent` title 65 chars, description 170. `gift-voucher` without `og:image`.
- January en/fr launch: add en/fr to hreflang + sitemap in the same release. `/en/about` is 404.
- Enable PageSpeed Insights + CrUX APIs on the GCP project behind `GOOGLE_API_KEY`, then measure performance.

## Not issues (checked)
Crawler "missing alt" = 217 decorative `alt=""` (false positive). GSC sitemaps API `indexed=0` (API disagrees with UI). −20 % until 22-12 is deliberate (commit 1879361). en/fr noindex intended.

## Limitations
No Chromium/Lighthouse (RAM). No PageSpeed/CrUX (403/429). No Merchant Center access. WebSearch is a proxy for AI answers, not real ChatGPT output. Repo branch `local` is behind prod; code read from `origin/main`.

## Recheck 2027-01-08
GSC impressions/position for /ca pages and Christmas queries; Merchant price-mismatch status; GEO 13-query check with `scripts/geo-citation-check.mjs`.

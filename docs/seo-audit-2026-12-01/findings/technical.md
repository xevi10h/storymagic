# Technical SEO audit: meapica.es (2026-12-01)

Score: 82

Method: raw/crawl-summary.json (160 pages), 104 live HTTP fetches (96 sitemap URLs + 8 extra), transport_check.py, page_checks.py on all 104 pages. Limitations: no Chromium/Lighthouse render; CWV unmeasured; HTTP-only JS-gap check done by comparing raw HTML to crawl content (no gap found). 'Critical noindex' findings from page_checks on /create, /auth, en, fr are intentional and excluded.

## What works
- All 160 crawled URLs return 200; zero broken internal links, zero redirect chains, zero orphans (crawl-summary.json).
- Redirects clean: http->https 308, www->apex 308, meapica.shop->meapica.es 308 (path preserved: /es/gifts), trailing slash /es/gifts/ -> /es/gifts 308, /ES -> /es 307, unknown path returns real 404 with noindex.
- Every indexable es/ca page has exactly one self-referencing canonical; hreflang es/ca/x-default in HTML head matches the sitemap xhtml:link set on all 96 sitemap URLs and is reciprocal.
- es/ca are indexable; en/fr serve `noindex, follow` as intended; /create, /auth, /review, /unsubscribe, /checkout are noindex; no noindex URL is in the sitemap.
- Content is server-rendered: full text, JSON-LD and h1 are in the raw HTTP HTML (no JS rendering gap); example-story pages carry 800+ words in HTML.
- B2C VAT: all 150 Offer nodes found across 104 URLs have priceSpecification.valueAddedTaxIncluded=true and EUR; visible prices carry 'IVA incluido'; Omnibus '30-day lowest price' shown on the gift-voucher page.
- TLS 1.3, Let's Encrypt valid until 2027-01-17 (47 days), HSTS max-age 63072000, TTFB 0.13-0.15 s, Vercel edge cache HIT.
- Crawler 'images_missing_alt' is a false positive: all 207 flagged images are alt="" (decorative card images inside text links); 0 images truly lack an alt attribute (page_checks.py: missing_alt 0 on all 100 pages).

## Findings

### 1. [Medium] Product JSON-LD price differs from the visible sale price on ~50 landing pages
- Evidence: Visible price on /es/gifts/*, /es/personalized-books/*, /es/themes/* is the Christmas sale price (27,92 / 39,92 / 7,92 EUR, list price struck through), but the Product Offer JSON-LD on those pages declares the list price (34.90 / 49.90 / 9.90) with no sale price and no priceValidUntil. Only the home (/es, /ca) emits the sale price (39.92 + StrikethroughPrice 49.90, validFrom 2026-11-13, priceValidUntil 2026-12-22). Example: https://meapica.es/es/gifts/christmas shows 27,92 EUR 19 times; its JSON-LD has only 34.90/49.90/9.90. Google's product/merchant rules want structured-data price to match the visible price. Peak season, so mismatch can suppress price rich results or raise a Merchant Center mismatch.
- Fix: Pass the same sale flag the home uses (`blackFriday`) to ProductJsonLd on every landing that renders the sale price (gifts, personalized-books ages, themes, in-catalan, about, compare), or derive it from the shared promo window so JSON-LD and UI cannot diverge. Remove after 22-12.
- Effort: Low | Surface: Codebase/CMS
- Verify: View-source on /es/gifts/christmas: Offer price 27.92 with priceValidUntil 2026-12-22 and valueAddedTaxIncluded true; Rich Results Test on that URL.
- Repo file: src/components/seo/JsonLd.tsx (prop `blackFriday`, default false on origin/main) and each page rendering <ProductJsonLd> without it (src/app/[locale]/gifts/[...], personalized-books/*, themes/*). Note: local checkout `local` branch is behind origin/main; sale code lives on origin/main.

### 2. [Medium] Hero/LCP image is lazy-loaded on 21 pages
- Evidence: page_checks first-image-lazy-loaded fires on 21 pages, e.g. https://meapica.es/es/gifts (above-the-fold live-cover image `<img loading="lazy" fetchPriority="auto">`, srcset up to w=3840, no image preload) and /es/advent. The home is correct (fetchPriority high, loading eager, image preload). Lazy hero delays LCP. LCP was not measured (PSI quota/403).
- Fix: Set `priority` (loading eager + fetchPriority high) on the first above-the-fold image of the LiveCover / hero component used by gifts, ages, themes, advent hubs, and cap `sizes` so the browser does not pick 3840 w.
- Effort: Low | Surface: Codebase/CMS
- Verify: Re-run page_checks on /es/gifts: first_image_lazy false; PSI LCP before/after once quota is available.
- Repo file: Hero cover component used by src/app/[locale]/gifts/page.tsx and sibling landings (the `data-testid="live-cover"` component).

### 3. [Low] Security headers missing (CSP, nosniff, framing, Referrer-Policy, Permissions-Policy); HSTS lacks includeSubDomains
- Evidence: transport_check.py on https://meapica.es: hsts-weak (max-age=63072000 only), csp-missing, nosniff-missing, clickjacking-protection-missing, referrer-policy-missing, permissions-policy-missing. No ranking impact, small trust/security hygiene.
- Fix: Add headers() in next.config.ts: X-Content-Type-Options nosniff, Referrer-Policy strict-origin-when-cross-origin, X-Frame-Options SAMEORIGIN (or frame-ancestors), Permissions-Policy; add includeSubDomains only after confirming every subdomain is HTTPS. Introduce CSP in report-only first (Stripe/analytics).
- Effort: Low | Surface: Codebase/CMS
- Verify: transport_check.py findings list empties.
- Repo file: next.config.ts (headers()) or vercel.json

### 4. [Medium] Thin hub pages (examples 106-125 words, themes 184, advent 250, blog index 280, gift-voucher 264)
- Evidence: thin-content (<200 words) on /es|ca/examples (125/135 visible words); crawler also lists themes, advent, blog, gift-voucher, tools under 300 words. They are hub/utility pages with images and links, so ranking harm is limited, but /examples and /themes are the internal-link hubs to ranking-relevant children.
- Fix: Add 100-200 words of unique intro copy plus 2-3 FAQ lines on /examples and /themes (age ranges, what is personalised, delivery by Reyes). No keyword stuffing.
- Effort: Low | Surface: Codebase/CMS
- Verify: Word count >=250 on the hubs.
- Repo file: src/app/[locale]/examples/page.tsx, src/app/[locale]/themes/page.tsx

### 5. [Low] Title/description length overruns on /advent; gift-voucher has no og:image
- Evidence: /es/advent title 65 chars and description 170 chars (limits 60/160): 'Calendario de Adviento gratis: 24 cuentos con su nombre | Meapica'. /es|ca/gift-voucher has og:title but no og:image (page_checks missing-og-image), weak share preview for a gift product.
- Fix: Shorten advent title to <=60 and description to <=160; add the standard opengraph-image to gift-voucher.
- Effort: Low | Surface: Codebase/CMS
- Verify: page_checks on /es/advent and /es/gift-voucher returns no title/og findings.
- Repo file: src/app/[locale]/advent/page.tsx, src/app/[locale]/gift-voucher/page.tsx

### 6. [Low] 60 internal links to parameterised /create URLs (same title/description, no canonical)
- Evidence: Landing CTAs link to /es/create?template=X&from=seo|catalog|home|example (60 URL variants in crawl, 31 per locale share one title 'Crea su cuento | Meapica' and one description; duplicate_titles in crawl-summary). They serve `noindex, nofollow`, have no canonical, and robots.txt `Disallow: /*/create/` does NOT match /es/create (no trailing slash), so they are crawlable. Safe because noindex is visible, but it burns crawl budget and pollutes crawl reports. Leaving crawlable is correct (blocking would hide the noindex).
- Fix: Optional: add rel="nofollow" to those CTA anchors, or drop the `from=` param from href and set it client-side on click. Fix the dead robots rule `/*/create/` -> `/*/create` only if you accept hiding the noindex (not recommended).
- Effort: Low | Surface: Codebase/CMS
- Verify: Crawl shows no /create?from= URLs, or GSC 'Excluded by noindex' stays flat.
- Repo file: src/app/robots.ts (DISALLOW), CTA components using `from=seo`

### 7. [Info] Image dimensions: 'images-missing-dimensions' flagged on 92 pages is mostly a false positive
- Evidence: 18 of 21 home images and 12/12 on /es/gifts/christmas are next/image `fill` inside aspect-ratio boxes (data-nimg="fill"), which reserve space and do not shift. Only genuine <img> without width/height or aspect-ratio container matter.
- Fix: No action unless Lighthouse CLS > 0.1 on field data.
- Effort: Low | Surface: Codebase/CMS
- Verify: CrUX/PSI CLS when quota available.
- Repo file: -

### 8. [Info] en/fr noindex pages: hreflang set omits self (expected today)
- Evidence: /en and /fr list es, ca, x-default but not themselves (hreflang-missing-self). Intended while noindex. Reminder for the January go-live: add en/fr to hreflang sets and to the sitemap in the same release, remove noindex, and note /en/about is currently 404.
- Fix: Prepare en/fr alternates in hreflangAlternates() and sitemap before removing noindex.
- Effort: Low | Surface: Codebase/CMS
- Verify: After go-live: hreflang reciprocal across es/ca/en/fr.
- Repo file: src/lib/seo-index.ts, src/app/sitemap.ts

### 9. [Info] Root `/` is a locale redirect (308 es, 307 ca/en/fr by Accept-Language) and appears in GSC as its own URL
- Evidence: https://meapica.es/ -> /es (308, cache private no-store); Accept-Language en/fr/ca -> 307 /en|/fr|/ca. GSC pages list shows `https://meapica.es/` with 4 impressions at position 1.0 (brand). Googlebot (no Accept-Language) gets /es, so indexing is fine. English-language visitors land on noindex /en by design until January.
- Fix: No action; watch that Google consolidates `/` into /es.
- Effort: Low | Surface: Hosting/DNS
- Verify: GSC URL Inspection of `/` shows canonical /es.
- Repo file: src/middleware.ts

# Content Quality + On-Page (meapica.es, 2026-12-01)

Score: 68/100

## What works

- Commercial pages are clean, specific and fact-dense: content_quality.py overall 86-97 (home 90, /compare 97, /personalized-books/5-7 93), filler 0 and AI-pattern 0 on all 8 sampled pages.
- Trust layer is strong: /es/about facts page with named maker (Xavier Huix Trenco, Barcelona), AI disclosure, returns/legal basis, privacy of child photos, delivery guarantee; legal page 2,974 words; Person author on Article.
- Facts agree across the 96 pages sampled: 30 pages / 12 scenes / 170 g / 20x20 cm / ages 2-12 / 7-10 business days / free shipping to península + Baleares; only competitor figures differ (on /compare, by design).
- "IVA incluido" within 120 characters of 895 of 901 price mentions on es/ca pages (exceptions: the gift-card buy button and two competitor shipping prices).
- Catalan pages are genuine Catalan (no Spanish leakage detected), titles/descriptions localised; no missing or duplicate titles, descriptions or H1s among indexable URLs (duplicates are only the noindex /create variants).
- Honest comparison page with sources and review date; no fabricated reviews or counts anywhere.

## Findings

### [High] Occasion and theme landing pages share about half of their text

Pairwise 6-word-shingle overlap (min-normalised) across the 10 /es/gifts/* pages averages 52 % (max 59 %, e.g. name-day vs sant-jordi) and across the 6 /es/themes/* pages 49 %. Each page is 730-810 words (christmas and three-kings 1,500), but the occasion-specific part is two paragraphs and three bullets (~150 words, see /es/gifts/communion); the rest is the same 10-world catalogue, the same FAQ pattern and the same CTA block. content_quality.py scores them well (communion 92, pirates 86) because the shared text is clean prose, so this is a uniqueness problem, not a quality-score one. With positions 35-80 on core queries, near-duplicate occasion pages compete with each other and give Google no reason to prefer one.

- Fix: Do not add more occasion pages. For the 4-5 occasions that match real search demand (Reyes, Navidad, cumpleaños, comunión, Sant Jordi), add 300+ words of occasion-specific content each: gift etiquette and timing for that occasion, a worked dedication example, who gives it (padrinos, abuelos), real example book for that age. Fold the weakest (first-birthday vs baptism: both "para leer a partir de los 2 años", 0.58 overlap) into one page or noindex until they have unique text.
- Effort: Medium | Surface: Codebase/CMS
- Repo file: src/messages/es.json (seo.gifts.<occasion>.* keys) and src/components/seo-landing/SeoLandingPage.tsx (shared template)
- Verify: Re-run the shingle check on pages-all/es_gifts_*.txt: target mean overlap under 35 % and 300+ unique words per kept page.

### [Medium] No customer reviews, photos of real printed books or buyer evidence anywhere on the site

Experience is the weakest E-E-A-T factor. No page shows a review, rating, testimonial, photo of a delivered book or a number of books made (grep for opiniones/reseñas/estrellas finds only competitor citations on /es/compare). Honesty is intact (no fake markup), but for a first-time B2C buyer of a personalised gift the site has no third-party proof, and ChatGPT-sourced visitors cannot corroborate it either. The roadmap already lists Trustpilot as pending.

- Fix: Create the Trustpilot / Google Business profile, send the review-request email to the first buyers, then show real reviews with <CustomerReviews> (ProductJsonLd already takes a reviews prop and only emits markup when visible reviews exist). Until then add one real photo of a printed book in hand on the home and /about (Gelato proof copy), clearly captioned.
- Effort: Medium | Surface: Off-Site Accounts
- Repo file: src/lib/reviews/published.ts, src/components/seo/JsonLd.tsx (reviews prop), docs/roadmap.md "Real reviews"
- Verify: After the first reviews are published: /es shows them visibly and Product JSON-LD gains aggregateRating with the same count and average.

### [Medium] Blog posts are 500-600 words, generic and without visible dates or sources

The 6 posts per language are 499-624 words (floor for a blog post: 1,500), content_quality.py information density 0.187 on /es/blog/gift-ideas-5-year-old (flag low-density, quality 74 vs 84-97 for commercial pages). They contain unsourced claims ("puede usar más de 2.000 palabras"), no first-hand experience and no visible publish or update date (only "Por Xavier Huix · 3 min de lectura"). Article JSON-LD gives all six posts the identical datePublished 2026-06-03T10:57:50.25+00:00 and dateModified 2026-10-02, which reads as a bulk job. The author is the founder with no stated child-development or publishing credentials. GSC shows the posts barely rank yet (ca/blog/gift-ideas-5-year-old: 6 impr at pos 5.3, ca/blog/first-communion-gift-ideas 8 impr pos 24.5), so there is a signal worth building on.

- Fix: Rewrite the two posts with real demand (Reyes gift ideas, ideas de regalo 5 años) to 1,200+ words with 2-3 cited sources (pediatric reading guidance, Plan Nacional de Lectura), a first-person section from the author, and show "Publicado / Actualizado" dates. Give each post its true publish date in the DB. Leave the other four until the first two prove traction.
- Effort: Medium | Surface: Codebase/CMS
- Repo file: src/lib/blog.ts, src/messages/es.json (blog posts), src/components/seo/JsonLd.tsx (ArticleJsonLd)
- Verify: Visible date line on each post; Article datePublished differs per post; word count 1,200+ for the rewritten two.

### [Medium] Order-deadline copy contradicts itself: "Se puede pedir hasta el 6 de enero" next to a 10-12 / 22-12 print deadline

On /es/gifts/christmas and /es/gifts/three-kings (and the ca equivalents) every seasonal edition card shows "Se puede pedir hasta el 6 de enero" beside the printed prices, while the same pages, /es/christmas-delivery, /es/about and the legal delivery guarantee say the printed book must be ordered by 10 December (Nochebuena) or 22 December (Reyes). The Christmas (Papá Noel) edition showing 6 January is wrong for any printed order after 10-12. A parent reading the card may order a printed Reyes book on 28 December and miss Reyes. The 6 January date is the template availability (create-store availableUntil), not the print deadline.

- Fix: Change the card line to the format-specific deadline ("Impreso: hasta el 10 de diciembre para Nochebuena. PDF: hasta el 6 de enero") or drive it from the same constants as /christmas-delivery. Apply to es, ca, en, fr message files.
- Effort: Low | Surface: Codebase/CMS
- Repo file: src/messages/es.json keys seo.gifts.*.edition*.until (also ca/en/fr.json); date source src/lib/create-store.ts (availableUntil, ~line 2434)
- Verify: All "until" strings on seasonal edition cards state the printed deadline; grep the rendered pages for "6 de enero" and expect it only next to "PDF".

### [Medium] Price state is inconsistent across pages (promo vs list)

Same product, same moment: /es shows 27,92 € (strikethrough 34,90), /es/themes/pirates shows "Desde 34,90 € 27,92 €", but /es/about, the blog CTA blocks ("Desde 34,90 € · IVA incluido"), /es/examples/* ("Tapa blanda 34,90 € · Tapa dura 49,90 €"), /es/tools/* and /es/christmas-delivery show only list prices, and /llms.txt states both. Not an error (the offer is deliberate and the Omnibus reference is the list price), but one buyer sees three different prices depending on the entry page, and /es/about is the "facts" page AI assistants quote. Combined with the JSON-LD mismatch (see schema/ecommerce) the structured data and the visible price disagree on most landing pages.

- Fix: Show the live offer wherever a price is shown, using the existing SalePrice component, or state once on /es/about "Oferta de Navidad -20 % hasta el 22 de diciembre: 27,92 € / 39,92 € / 7,92 €". Reverts automatically on 23-12 through the same window constants.
- Effort: Low | Surface: Codebase/CMS
- Repo file: src/components/seasonal/SalePrice.tsx, src/messages/es.json (about.facts.prices, examples price line, blog CTA block)
- Verify: Grep rendered pages: every "34,90 €" is either struck through next to 27,92 € or labelled list price.

### [Medium] Hub pages are thin (106-362 words) and carry no intro text

Crawler thin list outside noindex /create and /dashboard: /es|ca/examples (106/117 words), /es|ca/themes (184/236), /es|ca/blog (280/284), /es|ca/advent (250/272), /es|ca/gift-voucher (264/280). /es/gifts (362) and /es/tools (313) are only just above. These hubs are the internal-link parents of 40+ pages and have no body text to rank for "cuentos personalizados por temática" or "ejemplos de cuentos personalizados".

- Fix: Add a 150-250 word intro per hub (what the worlds are, how age bands map to worlds, which to pick) above the grid on /themes, /examples and /gifts. Leave advent and gift-voucher alone (transactional/utility).
- Effort: Low | Surface: Codebase/CMS
- Repo file: src/messages/es.json (themes.index, examples.index, gifts.index intro keys), src/app/[locale]/themes/page.tsx
- Verify: /es/themes and /es/examples reach 300+ words in the crawler.

### [Low] Titles and descriptions: 6 descriptions echo the title, 2 advent pages are truncated, several end in generic CTAs

metadata_template.py over 96 indexable URLs: site_risk low, templated_ratio 0.0, no shared CTA phrase flagged. Secondary flags: description_echoes_title on /es, /ca, /es|ca/gifts, /es|ca/personalized-books; brand_suffix_in_description on /es|ca/legal, /es/gifts/end-of-school, /es/gifts/name-day. Length: /es/advent title 65 chars and description 170, /ca/advent 61 and 181 (truncated in SERPs). 33 of 96 titles have no "| Meapica" suffix (fine). Occasion pages end with generic CTAs (Descúbrelo, Créalo hoy, Créala; 4 descriptions share "Vista previa antes de comprar."). Query alignment gap: no ES page title contains "regalar" for "cuento personalizado de navidad para regalar" (11 impr, pos 38.4).

- Fix: Apply the 12 candidate rows in findings/metadata-candidates.csv (also copied to fixes/04-titles-and-descriptions.csv). Rows for Christmas/Reyes are time-bound: revert on 11-12 and 23-12. Do not mass-edit the rest.
- Effort: Low | Surface: Codebase/CMS
- Repo file: src/messages/es.json and ca.json (seo.*.meta.title / description keys), src/lib/seo-landing.ts
- Verify: Re-run metadata_template.py: no description_echoes_title on /es, /ca; advent titles <=60 chars.

### [Low] Comparison page data is dated 2 October 2026

/es/compare says "datos revisados el 2 de octubre de 2026" and Article dateModified is 2026-10-02. Competitor prices (Mumablue 24,99 €, Wonderbly 29,99 €) change, and this page is cited by AI assistants. It is a good page (content_quality 97, sourced with numbered references), but a two-month-old date in peak season weakens trust.

- Fix: Re-check the four competitors before 06-01, update the date in text and in dateModified. Put a calendar reminder at the start of each quarter.
- Effort: Low | Surface: Codebase/CMS
- Repo file: src/messages/es.json (compare.reviewedAt), src/app/[locale]/compare/page.tsx
- Verify: Visible "revisados el" date and Article dateModified equal the review date.

### [Info] Crawler reports 217 "images missing alt": false positive, nothing to fix

crawl-summary counts alt="" as missing: images_missing_alt equals the number of alt="" tags on every page and there are 0 <img> tags without an alt attribute across the 96 sampled pages. The alt="" images are decorative layers (live-cover composite, avatar overlays in the portrait picker, step illustrations) or card thumbnails inside links that already carry text (blog/themes/personalized-books index). Informative images (blog hero, 16 example-book pages, 8 gift/theme images) have real alt text.

- Fix: No action. Optional: give the three home "Cómo funciona" step illustrations a short alt (they are the only content-bearing images with alt="").
- Effort: Low | Surface: Codebase/CMS
- Repo file: src/components/landing (how-it-works section)
- Verify: Do not report images_missing_alt as a finding for this site.

### [Info] /create URL variants are crawlable duplicates (noindex handled)

60 crawled /es|ca/create?from=...&template=... URLs share one title and description. They are noindex,nofollow (checked: meta robots on /es/create) and not in the sitemap, so they are not an indexing problem. robots.txt disallows /*/create/ (with trailing slash), so /es/create without slash is fetchable, which is why crawlers reach them. Internal CTAs create about 30 variants per language.

- Fix: No action needed for indexing. If crawl budget ever matters, change the Disallow to /*/create and keep the noindex.
- Effort: Low | Surface: Codebase/CMS
- Repo file: src/app/robots.ts
- Verify: curl -s https://meapica.es/es/create | grep robots shows noindex, nofollow.


## fact_contradictions

[
 {
  "claim": "Offer price",
  "values": [
   "/es JSON-LD 27.92 EUR (strikethrough 34.90)",
   "/es/themes/pirates JSON-LD price 34.90 while visible price is 27,92 €",
   "/es/about visible \"Desde 34,90 €\""
  ],
  "type": "price"
 },
 {
  "claim": "Order deadline for printed Christmas/Reyes book",
  "values": [
   "\"Se puede pedir hasta el 6 de enero\" (edition cards)",
   "10 de diciembre (Nochebuena) / 22 de diciembre (Reyes) (/christmas-delivery, /about, /legal, home)"
  ],
  "type": "date"
 }
]

## eeat_breakdown

{
 "experience": 45,
 "expertise": 55,
 "authoritativeness": 40,
 "trustworthiness": 85,
 "note": "Internal model, not Google weights. Experience/Authoritativeness are low because there are no reviews, no external citations and no first-hand evidence; Trust is high because of the facts page, legal data and delivery guarantee."
}

## ai_citation_readiness

78

## metadata_template

{
 "pages_checked": 96,
 "templated_count": 0,
 "templated_ratio": 0.0,
 "site_risk": "low",
 "shared_cta_phrases": {}
}

## limitations

[
 "No Chromium/Lighthouse run (per brief); text extracted from raw server HTML (pages are server-rendered).",
 "Overlap figures use 6-word shingles over <main> text and are an approximation.",
 "GSC data is 28 days with tiny impression counts (max 90): directional only.",
 "Fix CSV: findings/metadata-candidates.csv (12 rows, es/ca)."
]

# E-commerce SEO / Merchant listings (meapica.es, 2026-12-01)

Score: 66/100

## What works

- Google Merchant feed exists and is well built: https://meapica.es/feeds/google-merchant.xml returns 200 application/xml with X-Robots-Tag noindex, 20 printed items (2 generic + 9 worlds x2), unique ids, price 49.90/34.90 EUR + sale_price 39.92/27.92 + sale_price_effective_date to 2026-12-22T23:59+0100, availability in_stock, brand, identifier_exists no, condition new, google_product_category 543543, age_group kids, 1500x1500 images (200), shipping free with handling 2-4 + transit 5-6.
- Feed, page, markup and /llms.txt agree on the home: 27,92 / 39,92 / 7,92 EUR with IVA incluido, window to 22 December, list price kept as the Omnibus reference (lowest price of the previous 30 days stated on the gift-voucher page).
- Prices carry VAT text: "IVA incluido" within 120 characters of 895 of 901 price mentions; valueAddedTaxIncluded true on all Offers and strikethrough specs.
- Shipping and return policy are consistent across markup, feed, Merchant Center account (no returns, Estándar para España) and legal text; delivery guarantee dates (10-12 / 22-12) agree on 6 pages.
- Product pages show the signals Google asks for: price, free shipping, delivery window, preview before payment, returns statement; no fake reviews, no fabricated ratings or stock scarcity.
- ChatGPT product feed also served (/feeds/openai-products.jsonl) with the PDF item kept, as documented.

## Findings

### [High] Landing-page Product price disagrees with the visible price and the feed sale price

Same finding as schema.md, seen as Merchant listings risk: feed items meapica-pirates-softcover etc. carry price 34.90 EUR + sale_price 27.92 EUR (sale_price_effective_date 2026-11-13..2026-12-22) and link to /es/themes/pirates, whose page shows 27,92 € but whose JSON-LD says price 34.90. Merchant Center cross-checks the landing page (visible text and structured data) against the feed; the home is consistent, the 46 other Product URLs are not.

- Fix: Ship the ProductJsonLd change in schema.md (derive sale from the window for every caller) before the Christmas peak; then re-fetch the feed and check Diagnostics.
- Effort: Low | Surface: Codebase/CMS
- Repo file: src/components/seo/JsonLd.tsx (ProductJsonLd); feed side already correct in src/lib/merchant-feed.ts
- Verify: Merchant Center diagnostics: no "mismatched price (page crawl)" warnings after the re-fetch.

### [Medium] PDF still named on the page after Merchant disapproved e-book items

See schema.md. The Google feed has 20 printed items and no "PDF" (live XML, 2026-12-01). Page markup keeps the PDF Offer and "(incluye PDF)". TO CONFIRM whether Merchant still shows ebooks_policy_violation: not verifiable without account access.

- Fix: Check Merchant Center > Products now; if any item warns, drop the PDF Offer and "(incluye PDF)" from JSON-LD.
- Effort: Low | Surface: Codebase/CMS
- Repo file: src/components/seo/JsonLd.tsx (offerNames)
- Verify: Diagnostics clean for 20 items.

### [Medium] No reviews or ratings: product-rating features unavailable and trust gap for new buyers

No review, rating or testimonial on any page; markup honestly has none. Without them Merchant listings and organic snippets show no stars and the only trust cues are the facts page, the delivery guarantee and the free preview. Roadmap item "Real reviews" and "Trustpilot profile" are still open; Meta ads did not convert and ChatGPT (which cites third-party reviews) is the best channel.

- Fix: Open Trustpilot (set TRUSTPILOT_REVIEW_URL), email the first buyers, then publish real reviews with <CustomerReviews>. Never seed reviews.
- Effort: Medium | Surface: Off-Site Accounts
- Repo file: src/lib/product-facts.ts (TRUSTPILOT_REVIEW_URL), src/lib/reviews/
- Verify: Reviews visible on /es and Product JSON-LD aggregateRating present with matching numbers.

### [Low] Gift-card buy button quotes a price without "IVA incluido"

On /es/gift-voucher and /ca/gift-voucher the button reads "Comprar tarjeta regalo · 39,92 €" with no VAT note in the same element; the format cards above say "IVA incluido", the button does not. House rule for B2C: any CTA that quotes a price carries "IVA incluido" (RDL 24/2021 / LGDCU). This is the only price mention of 901 without a nearby IVA note (two others are competitor shipping prices on /compare).

- Fix: Change the string to "Comprar tarjeta regalo · {price} IVA incluido" (ca: "IVA inclòs") in all four locales.
- Effort: Low | Surface: Codebase/CMS
- Repo file: src/messages/es.json:3612 (gift-voucher buy), ca.json, en.json, fr.json; component src/components/gift-voucher/GiftVoucherForm.tsx
- Verify: Rendered button text ends with IVA incluido.

### [Low] Canarias, Ceuta and Melilla are not excluded from the shipping offered to Google

Feed shipping is country-level ES (Google rejects postal_code for ES, documented in merchant-feed.ts). The page markup excludes postal codes 35, 38, 51, 52 but the feed does not, so buyers there can see the offer and hit the checkout block. The docs say the account-level shipping policy covers Spain; whether Canary/Ceuta/Melilla are excluded there is TO CONFIRM.

- Fix: In Merchant Center shipping settings add region exclusions for Canarias, Ceuta and Melilla on "Política de envío 20 43" (browser-session skill).
- Effort: Low | Surface: Off-Site Accounts
- Repo file: n/a (Merchant Center settings); src/lib/merchant-feed.ts comment documents the limitation
- Verify: Shipping settings list the three regions as not served.

### [Low] World landing pages reuse the home cover images in their Product schema

Product image on /es/themes/pirates is the same six showcase covers as the home (first: dinosaur cover 159f5965...), not a pirate cover, while the feed uses meapica-pirates-hardcover.jpg. A shopper and Google see a mismatch between the world named in the title and the pictured book.

- Fix: Pass feedWorldImages(slug).hardcover as the first image on world pages (same file the feed uses; 1500x1500, IPTC AI-source tag already embedded).
- Effort: Low | Surface: Codebase/CMS
- Repo file: src/components/seo/JsonLd.tsx (productImages), src/lib/merchant-feed.ts (feedWorldImages)
- Verify: First Product image on /es/themes/pirates is /images/feed/meapica-pirates-hardcover.jpg.


## merchant_listings_eligibility

{
 "eligible_on_paper": true,
 "blockers_to_check": [
  "price mismatch on 46 landing URLs (High)",
  "PDF wording on the page (TO CONFIRM)",
  "account state after 2026-10-23 suspension: TO CONFIRM in Merchant Center (not verifiable externally)"
 ],
 "feed_url": "https://meapica.es/feeds/google-merchant.xml",
 "feed_items": 20,
 "feed_code": "src/lib/merchant-feed.ts, src/app/feeds/google-merchant.xml/route.ts"
}

## scores

{
 "schema_completeness": 72,
 "images": 80,
 "content_uniqueness": 58,
 "pricing_signals": 70,
 "internal_linking": 78,
 "overall": 66
}

## data_source

On-page analysis (static) + live feed fetch; no DataForSEO, no marketplace data.

## limitations

[
 "No Merchant Center / Google account access: item statuses, disapprovals and Shopping impressions are unknown.",
 "No marketplace or price-competitiveness data (DataForSEO not used; /compare cites competitors as of 2026-10-02).",
 "No browser: add-to-cart flow behind /create (noindex) was not walked."
]

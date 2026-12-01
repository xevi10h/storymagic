# Schema / Structured Data (meapica.es, 2026-12-01)

Score: 72/100

Sources: raw server HTML of 19 pages in pages/, crawl-summary.json schema_types for all 160 URLs, origin/main code (the checked-out repo branch `local` is behind production; production = origin/main 9cf95e8).

## What works

- Home graph validates: Organization (logo ImageObject 512x512, ContactPoint, founder Person with @id, sameAs x3, MerchantReturnPolicy), WebSite, WebPage; @context https://schema.org, absolute URLs, ISO 8601 dates.
- valueAddedTaxIncluded true on every UnitPriceSpecification of every Product page checked (home + 10 landing/product URLs); priceCurrency EUR everywhere; availability InStock; itemCondition NewCondition.
- Home sale markup is textbook: price 27.92 + StrikethroughPrice 34.90 (UnitPriceSpecification), validFrom/priceValidUntil = the real window to 22-12 (matches /llms.txt and the feed sale_price_effective_date).
- Shipping and returns are complete and consistent with the feed and policy: OfferShippingDetails free, postalCodeRange 01000-34999 / 36000-37999 / 39000-50999 (excludes 35, 38, 51, 52), handling 2-4 + transit 5-6 business days = the 7-10 day promise; MerchantReturnNotPermitted with art. 103 c LGDCU text and the 30-day defect remedy.
- No fabricated AggregateRating or Review anywhere; Article/Breadcrumb valid on blog, /compare and landing pages; Person author resolves to /es/about#author (the anchor exists).
- No deprecated types recommended or present (no HowTo, no SpecialAnnouncement); every JSON-LD block on the 19 pages parsed without errors.

## Findings

### [High] Product Offers ignore the live Christmas offer on every page except the home (price mismatch with visible price and with the feed)

Home /es emits Offers at 39.92 / 27.92 / 7.92 EUR with validFrom 2026-11-13, priceValidUntil 2026-12-22T23:59:59+01:00 and a StrikethroughPrice (49.90 / 34.90 / 9.90). The other 46 crawled URLs that carry Product (/es|ca/themes/*, /gifts/*, /personalized-books/{2-4,5-7,8-12,in-catalan,in-catalan/by-age}, /about, /compare, /ca/gifts/tio-de-nadal) emit price 49.90 / 34.90 / 9.90 with no sale. Evidence: /es/themes/pirates shows "Desde 34,90 € 27,92 €" in the visible page and price "34.90" in JSON-LD; the Merchant feed sends price 34.90 + sale_price 27.92 for the same item. Google compares markup, visible price and feed; a mismatch is a classic cause of merchant-listing price disapprovals and snippet suppression. Cause: ProductJsonLd takes a blackFriday prop and only the home page passes it.

- Fix: Make the sale logic the default inside ProductJsonLd (derive from isBlackFriday(spainToday()) for every caller) instead of an opt-in prop, so the whole site flips on 13-11 and reverts on 23-12 by itself. Ready-made block for /es/themes/pirates: fixes/01-product-sale-offers-landing-pages.jsonld.
- Effort: Low | Surface: Codebase/CMS
- Repo file: src/components/seo/JsonLd.tsx (ProductJsonLd: remove the blackFriday opt-in, lines ~244-270); callers src/components/seo-landing/SeoLandingPage.tsx:162, src/app/[locale]/about/page.tsx:67, compare/page.tsx:71, gifts/tio-de-nadal/page.tsx:87, personalized-books/in-catalan/page.tsx:64 and in-catalan/by-age/page.tsx:89
- Verify: View source of /es/themes/pirates: offers price 27.92 with a StrikethroughPrice 34.90 and priceValidUntil 2026-12-22; on 23-12 it reverts to 34.90 with no sale fields.

### [Medium] Product markup sits on pages that are not product pages, repeated 46 times with the same name

The identical Product ("Cuento personalizado para niños", three Offers, no @id, no url) is emitted on /about, /compare, 10 gift pages, 5 age pages, 6 theme pages and their Catalan twins. Google asks that Product markup describe the product the page is about: /about and /compare (an Article about competitors) are not product pages. World pages (pirates, space) describe one story world but carry the generic name and the generic home cover images, while the feed already has world-specific items with ids meapica-pirates-hardcover etc.

- Fix: Remove ProductJsonLd from /about and /compare (keep Organization/AboutPage/Article). On /themes/<slug> use the world name and the feed sku (meapica-<slug>-hardcover|softcover) plus the world cover as image, and give the Product a stable @id. No new facts needed: names and ids come from merchant-feed.ts.
- Effort: Medium | Surface: Codebase/CMS
- Repo file: src/app/[locale]/about/page.tsx:67 and compare/page.tsx:71 (remove); src/components/seo/JsonLd.tsx (add name/sku/image/@id params); src/lib/merchant-feed.ts (WORLD_SUBJECT, feedWorldImages) as the source
- Verify: Rich Results Test on /es/themes/pirates: one Product named for the world, offers sku equals the feed id; /es/about has no Product.

### [Medium] Offers and names still say "incluye PDF" after Merchant disapproved the PDF as an e-book

docs/stack.md records that Merchant Center disapproved all 21 items on 2026-11-21 (ebooks_policy_violation, "Digital books not supported") because of the PDF item and "(incluye PDF)" in titles; the Google feed was cleaned (no "PDF" in the XML, verified: the live feed has 20 printed items and the string PDF does not appear in titles). The on-page Product JSON-LD still lists a PDF digital Offer and names the printed Offers "Tapa dura (incluye PDF)" / "Tapa blanda (incluye PDF)", and visible copy says "con PDF incluido". Free listings can also be built from page markup; whether this re-triggers the policy cannot be verified from outside. TO CONFIRM in Merchant Center diagnostics.

- Fix: If the item is still disapproved or warns about page content, remove the PDF Offer from the Product (give the PDF its own Product page or none) and rename the printed offers "Tapa dura" / "Tapa blanda" in JSON-LD only. Keep the visible "PDF incluido" for buyers.
- Effort: Low | Surface: Codebase/CMS
- Repo file: src/components/seo/JsonLd.tsx (offerNames, BOOK_FORMATS loop)
- Verify: Merchant Center > Products > Diagnostics shows no ebooks_policy_violation after the next fetch.

### [Low] Six blog posts share one datePublished and none has a visible date; Article lacks image on 5 page types

All six /es and /ca blog Articles carry datePublished 2026-06-03T10:57:50.25+00:00 and dateModified 2026-10-02T08:20:14 (three-kings: 08:17:55). Article on /compare, /personalized-books/in-catalan(/by-age), /looks-like-your-child and /ca/gifts/tio-de-nadal has no image property (recommended by Google); publisher has no logo. No error, no rich-result loss, but the identical timestamps look generated.

- Fix: Store the real publish date per post and add the primary image to GuideArticleJsonLd; add publisher.logo (https://meapica.es/images/icon-512.png, already used by Organization).
- Effort: Low | Surface: Codebase/CMS
- Repo file: src/components/seo/JsonLd.tsx (ArticleJsonLd, GuideArticleJsonLd), src/lib/blog.ts
- Verify: Each post has a distinct datePublished; Rich Results Test shows Article with image.

### [Info] FAQPage on 64 pages: no Google rich result since 7 May 2026

64 crawled URLs carry FAQPage (every gift, theme, age page, /about, /legal, /christmas-delivery, /tools/*). Per the plugin rules Google retired FAQ rich results for all sites on 7 May 2026, so this is harmless but earns no SERP feature; any AI visibility benefit is unconfirmed. The visible FAQ text matches the markup (checked on home: 8 questions, answers identical to the on-page FAQ, prices 27,92 / 39,92 / 7,92 with IVA incluido).

- Fix: Keep (visible FAQs help users and AI answers); do not add FAQPage to new pages for rich-result reasons.
- Effort: Low | Surface: Codebase/CMS
- Repo file: src/components/seo/JsonLd.tsx (FAQJsonLd)
- Verify: n/a

### [Info] Book schema on example pages is valid but cannot earn a rich result

/es|ca/examples/<slug> emit Book with name, abstract, image, author Organization, inLanguage, isFamilyFriendly. Google has no book rich result without a workExample/edition; no error. The books are AI-generated for real customers or demos, so author = Organization is the honest choice.

- Fix: No change. Do not add fake isbn / aggregateRating.
- Effort: Low | Surface: Codebase/CMS
- Repo file: src/app/[locale]/examples/[slug]/page.tsx
- Verify: n/a


## unconfirmed_facts

[
 "Organization legalName / taxID / vatID: the seller is an autónomo; the NIF is a personal identifier, not emitted. TO CONFIRM with the owner whether to publish it (the legal page already names the maker).",
 "Organization postal address: only addressLocality Barcelona + ES is published. Street address TO CONFIRM (not required for Product or Organization rich results).",
 "aggregateRating / review: none exist; correctly absent. Add only after real reviews are visible on the page.",
 "gtin / mpn: not applicable (made to order; the feed uses identifier_exists=no). Do not invent.",
 "Merchant Center account status after the 2026-10-23 suspension and 2026-11-21 ebooks disapproval: cannot be verified from outside; TO CONFIRM in Merchant Center.",
 "Real publish dates of the six blog posts: TO CONFIRM from the DB before correcting datePublished."
]

## detected

{
 "home": [
  "Organization",
  "WebSite",
  "WebPage",
  "Product",
  "FAQPage"
 ],
 "landing (gifts/themes/ages)": [
  "BreadcrumbList",
  "FAQPage",
  "Product"
 ],
 "blog": [
  "Article",
  "BreadcrumbList"
 ],
 "examples": [
  "Book",
  "BreadcrumbList"
 ],
 "tools": [
  "BreadcrumbList",
  "FAQPage"
 ],
 "legal": [
  "FAQPage"
 ],
 "about": [
  "AboutPage",
  "BreadcrumbList",
  "FAQPage",
  "Product"
 ]
}

## fix_files

[
 {
  "file": "fixes/01-product-sale-offers-landing-pages.jsonld",
  "for": "/es/themes/pirates (same shape for every landing page once ProductJsonLd derives the sale itself)",
  "facts_source": "home Product JSON-LD live on 2026-12-01 + landing page markup",
  "unknown_properties_omitted": "none"
 }
]

## limitations

[
 "JSON-LD checked from raw server HTML of 19 pages (home, 3 landing families, blog, about, compare, examples, tools, legal, delivery, voucher, ca tio-de-nadal) and crawl-summary schema_types for all 160; Google Rich Results Test not run (needs a browser session).",
 "Server-rendered: JSON-LD is present in the raw HTML, no JS rendering needed."
]

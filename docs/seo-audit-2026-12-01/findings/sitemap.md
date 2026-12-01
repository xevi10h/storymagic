# Sitemap audit: meapica.es (2026-12-01)

Score: 88

Method: sitemap_discovery.py --expand --json, full sitemap.xml parse, two-way diff vs crawl-summary.json, live fetch of all 96 URLs. Sitemap GSC indexed=0 is a known API quirk, not a finding.

## What works
- https://meapica.es/sitemap.xml valid urlset, declared in robots.txt, 96 URLs, 41,110 bytes, 0 duplicates, 0 invalid loc (sitemap_discovery.py --expand).
- Two-way diff vs crawl: 0 sitemap URLs missing from the crawl; every non-parameter crawled URL is in the sitemap except the 5 intentionally excluded: `/` (redirect), /es|ca/create, /es|ca/dashboard (noindex/auth). 0 uncrawled sitemap URLs.
- All 96 sitemap URLs return HTTP 200 on direct fetch (no redirects, no noindex, no x-robots-tag); every one is self-canonical.
- Per-URL xhtml:link hreflang (es, ca, x-default) is byte-identical to the HTML <head> hreflang on all 96 URLs.
- Only es/ca indexable URLs listed; no en/fr, no query-string URLs, no meapica.shop URLs, no cross-host URLs.
- Locale-specific slugs handled correctly: 5 ES-only and 5 CA-only example pages plus ca/gifts/tio-de-nadal and ca/personalized-books/in-catalan/by-age carry only their own language hreflang (no broken alternates).

## Findings

### 1. [Low] lastmod present on only 32 of 96 URLs and stale (newest 2026-10-27)
- Evidence: lastmod_count 32/96; values 2026-10-02 (24 URLs, mostly identical), 10-09 (4), 10-19 (2), 10-27 (2). The code comment says lastModified is only set where a real content date exists (blog rows), which is a defensible policy, but the Christmas/offer landings (gifts/christmas, three-kings, home, christmas-delivery) changed since mid-November (sale prices validFrom 2026-11-13) and carry no or stale lastmod. Google uses lastmod only when consistently accurate.
- Fix: Add real lastmod dates for the pages that actually change: home, gifts hub, christmas-delivery, gifts/christmas, gifts/three-kings, advent, tools (ADVENT_CONTENT_UPDATED / TOOLS_CONTENT_UPDATED already exist as sources). Do not use build time.
- Effort: Low | Surface: Codebase/CMS
- Verify: sitemap.xml lastmod_count rises, dates match real edits.
- Repo file: src/app/sitemap.ts

### 2. [Info] priority and changefreq emitted on all 96 URLs
- Evidence: 96 <priority> and <changefreq> tags; Google ignores both. Harmless.
- Fix: Optional: drop them to shrink the file.
- Effort: Low | Surface: Codebase/CMS
- Verify: -
- Repo file: src/app/sitemap.ts

### 3. [Info] Single flat sitemap mixes nothing, but no separate image or legacy-shop map is declared in robots.txt
- Evidence: robots.txt declares only /sitemap.xml. The repo has src/app/sitemap-shop-legacy.xml (commit d3dd234, 'old meapica.shop URL sitemap'); that belongs on meapica.shop for the Change of Address, not on meapica.es, so no action. 96 URLs is far below the 50,000 limit.
- Fix: None.
- Effort: Low | Surface: Codebase/CMS
- Verify: -
- Repo file: src/app/sitemap-shop-legacy.xml

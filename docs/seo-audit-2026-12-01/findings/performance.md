# Performance audit: meapica.es (2026-12-01)

Score: None

Limitations: PSI keyed call 403 (API not enabled), keyless 429 daily quota, no Chromium. Score null: no lab or field CWV. Evidence below is HTTP-only (TTFB, size, preload, script inventory).

## What works
- TTFB 0.13-0.15 s on /es, /es/gifts/christmas, /es/personalized-books (curl, edge cache HIT); responses are Brotli/gzip: 81 KB, 90 KB, 68 KB over the wire.
- Home LCP candidate handled well: hero image preloaded with fetchPriority high, loading eager; 4 font files preloaded (woff2); 17 of 18 scripts async/defer; zero third-party scripts or hosts in the home HTML.
- Static prerender (x-nextjs-prerender: 1), ISR hit on Vercel, full SSR HTML.

## Findings

### 1. [Medium] Core Web Vitals NOT measured: PSI/CrUX unavailable
- Evidence: pagespeed_check.py with the configured GOOGLE_API_KEY returned HTTP 403 for both PSI and CrUX (API not enabled for that key). Keyless retry returned 429 'Queries per day' quota exceeded (3 attempts). Chromium/Lighthouse disallowed by brief. LCP, INP, CLS, performance score: null. The page URLs tested were /es only; no product page was reachable.
- Fix: Enable PageSpeed Insights API and Chrome UX Report API on the Google Cloud project behind GOOGLE_API_KEY (or use a different key), then re-run pagespeed_check.py on /es and /es/gifts/christmas. With ~100 impressions/week, CrUX field data for the origin may not exist; use lab data.
- Effort: Low | Surface: Off-Site Accounts
- Verify: pagespeed_check.py returns lighthouse_scores and lab_metrics.
- Repo file: -

### 2. [Low] Large inline RSC payload: 487 KB HTML on the home (310 KB of __next_f.push data)
- Evidence: /es HTML is 486,925 bytes uncompressed (81 KB compressed); about 310 KB is inlined RSC flight data. Other pages 270-440 KB (examples 400-428 KB). Compression keeps the transfer small, but parse cost and DOM-embedded data grow with each page and body has 76 direct children (wide-dom-node on 101 pages).
- Fix: Check which client components receive large props (all template/theme data, story text) and pass only what the client needs; keep long story text as server components. Low priority until CWV data shows an INP/TBT problem.
- Effort: Medium | Surface: Codebase/CMS
- Verify: Raw HTML size on /es below ~250 KB; PSI TBT/INP.
- Repo file: src/app/[locale]/page.tsx and the client components it imports

### 3. [Low] srcset offers w=3840 for small hero/cover images
- Evidence: next/image requests include up to w=3840 and w=2048 (e.g. /_next/image?url=%2Fimages%2Ftemplates%2Fchristmas.jpg&w=3840, hero preload on home lists widths up to 3840). A tight `sizes` and a reduced deviceSizes list avoid oversized candidates on retina phones.
- Fix: Set images.deviceSizes in next.config.ts to <=1920 and ensure `sizes` on the cover/hero components; combine with the lazy-LCP fix.
- Effort: Low | Surface: Codebase/CMS
- Verify: Network panel/PSI 'Properly size images'.
- Repo file: next.config.ts

### 4. [Info] Cache-Control on HTML is max-age=0, must-revalidate
- Evidence: Normal for Vercel ISR with edge caching (x-vercel-cache HIT, age 2). Not a problem.
- Fix: None.
- Effort: Low | Surface: Hosting/DNS
- Verify: -
- Repo file: -

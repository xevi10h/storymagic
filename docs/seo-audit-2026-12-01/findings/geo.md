# AI Search Readiness (GEO) — meapica.es (2026-12-01)

Score: 62/100 (heuristic)

## What works
- AI crawler groups explicit and permissive; no search crawler blocked
- SSR content: 1756 words without JS
- llms.txt (4,9 KB) and llms-full.txt (52 KB) live with prices incl. IVA, cutoffs, returns, key pages
- /es/about facts page, Person author, AI disclosure shipped
- Offer JSON-LD valueAddedTaxIncluded true on both soft/hard and strikethrough price
- FAQPage JSON-LD answers delivery/returns/price questions directly
- /es/compare is a dated, sourced comparison (citable format)

## Findings

### 1. [High] Zero third-party entity footprint: Meapica is not cited by any search/answer proxy and has no review, directory or press presence
- Evidence: WebSearch proxy: Meapica appeared in 0/13 baseline queries (prior ChatGPT baseline: 3/13). Answers named Mumablue, LudoBooks, Tadagift (Etsy), Valemoon, Trastobooks (Trustpilot 4,3/332), Lola Pirindola, Wonderbly, Librio. Query 'meapica.es opiniones' returned nothing about the domain. es.trustpilot.com/review/meapica.es returned 403 to curl (existence not confirmed). sameAs lists only Instagram, TikTok and a numeric Facebook page (Facebook page title 'Meapica | Barcelona', 12 followers, category 'Distribuidor de libros y revistas'). No LinkedIn page (404), YouTube, Reddit, Wikidata or Trustpilot found. Brand-mention signals (YouTube, Reddit, reviews) are the strongest correlates of AI citation and Meapica has none.
- Fix: Open a Trustpilot profile and invite real buyers of the first shipped copies; list Meapica on Spanish roundup articles that already cite competitors (Educacion 3.0 'cuentos personalizados', ADSLZone mejores webs, Que.es); add a Google Business-style/Facebook category fix ('Tienda de libros'); add each new profile to Organization.sameAs.
- Effort: Medium | Surface: Off-Site Accounts
- Verify: Re-run WebSearch for 'Meapica opiniones' and the 13 baseline queries on 2027-01-05; Trustpilot URL returns 200 with >=5 reviews.
- Repo file: /Users/xavierhuixtrenco/Desktop/Casmar/kids-book/src/lib/product-facts.ts (sameAs)

### 2. [Low] llms.txt fails Lighthouse format check: no Markdown links, URLs written as 'Label: https://...'
- Evidence: agentic_check.py llms-txt = fail: 'contains no Markdown links'; 2 malformed-link warnings (Delivery line 27, Key pages line 35 onward). Content itself is high quality (prices with IVA incluido, deadlines, returns, key pages, contact) and llms-full.txt is 52 KB / 200. llms.txt has no Google Search weight; fix is cheap and removes a Lighthouse red.
- Fix: Rewrite the 'Key pages' and 'Delivery' lists as '- [Name](URL): description' and move the prices/book facts above the first H2 or under H2 link lists. Do not re-create the file.
- Effort: Low | Surface: Codebase/CMS
- Verify: curl https://meapica.es/llms.txt | grep -c '](http' > 10; agentic_check.py llms-txt = pass.
- Repo file: /Users/xavierhuixtrenco/Desktop/Casmar/kids-book/src/app/llms.txt/route.ts

### 3. [Low] Founder name differs across surfaces (Xavier Huix vs Xavier Huix Trenco)
- Evidence: Organization JSON-LD founder.name = 'Xavier Huix'; llms.txt and /es/about legal text use 'Xavier Huix Trenco'. Both appear on /es/about. Not a contradiction of fact, but the entity has two name strings and Person has no sameAs to a profile.
- Fix: Pick one display name for Person schema (keep legal name in the legal notice) and add a Person sameAs (LinkedIn) once a profile exists.
- Effort: Low | Surface: Codebase/CMS
- Verify: Search page source for founder.name; value identical on /es, /ca, /es/about.
- Repo file: /Users/xavierhuixtrenco/Desktop/Casmar/kids-book/src/lib/product-facts.ts

### 4. [Medium] Reyes/Christmas freshness: answer-ready delivery cutoffs exist but AI answers for 'llegue antes del 6 de enero' cite none of the shops
- Evidence: Query 'Cuento personalizado para regalar en Reyes, que llegue antes del 6 de enero' returned only generic Reyes articles and Tally forms; no shop gave a cutoff. Meapica has /es/christmas-delivery, a dated on-time guarantee and FAQ JSON-LD with the 10 Dec / 22 Dec cutoffs, i.e. the content that answers it exists but is not surfacing. Window is short: print cutoff for Nochebuena is 10 Dec (9 days).
- Fix: Keep /es/christmas-delivery and the Reyes FAQ updated daily until 22 Dec; add a one-paragraph direct answer (first 40-60 words) 'Hasta cuando pedir un cuento personalizado para Reyes: 22 de diciembre' at top of /es/gifts/three-kings and /es/christmas-delivery; mirror in /ca. Submit nothing to search engines manually (read-only audit).
- Effort: Low | Surface: Codebase/CMS
- Verify: Page source of /es/gifts/three-kings has the cutoff sentence in the first 60 words of main content.
- Repo file: /Users/xavierhuixtrenco/Desktop/Casmar/kids-book/src/components/seo-landing/ReyesEdition.tsx

### 5. [Medium] Platform readiness is good on access, weak on corroboration
- Evidence: AI crawlers explicitly allowed (OAI-SearchBot, ChatGPT-User, GPTBot, Claude-SearchBot, Claude-User, ClaudeBot, PerplexityBot, Perplexity-User, Applebot, Bingbot, Google-Extended, Applebot-Extended). Server-rendered (1756 words without JS). Org + Product + FAQPage JSON-LD present, Offer has valueAddedTaxIncluded true. ChatGPT converts best, so Bing index freshness matters: GSC cannot show it.
- Fix: Verify Bing Webmaster Tools coverage for the 47 es + ca URLs (account action, not done here) because ChatGPT Search and Copilot lean on Bing.
- Effort: Low | Surface: Off-Site Accounts
- Verify: Bing Webmaster Tools URL Inspection on /es and /es/personalized-books shows 'indexed'.

## Search & Entity Grounding Check (WebSearch Proxy)
Label: WebSearch proxy, NOT live ChatGPT output. Point-in-time 2026-12-01; answers vary by model, session, location. Recheck: 2027-01-05. Prior ChatGPT baseline 3/13; proxy 0/13.

| # | Query | Appeared | Sources cited |
|---|---|---|---|
| 1 | ¿Qué web me recomiendas para regalar un cuento personalizado a un niño de 4 años? | No | etsy.com/shop/TadaGift, educaciontrespuntocero.com, imageneseducativas.com (Mumablue), similarlabs.com (Scarlett Panda), mercadolibre.cl |
| 2 | Mejores libros personalizados para niños en España | No | educaciontrespuntocero.com, que.es, trustpilot.com (Trastobooks), etsy.com TadaGift |
| 3 | Cuento personalizado para regalar en Reyes, que llegue antes del 6 de enero | No | tally.so forms, guiainfantil.com, xataka.com.mx, eltiempo.com |
| 4 | Libro personalizado con el nombre y la foto de mi hijo | No | etsy.com TadaGift, xataka.com (AI books article), huntscreens.com Little Hero Book, aitoolly.com TinyHeroStories, bookfoundry.ai |
| 5 | Cuento personalizado para niños de 8 a 12 años | No | musely.ai, llamagen.ai, guiainfantil.com, educaciontrespuntocero.com |
| 6 | Regalo original de bautizo: libro personalizado | No | elcorteingles.es, c-and-a.com, diezminutos.es, etsy.com MagicalBookLab |
| 7 | Cuento personalizado de dinosaurios con el nombre del niño | No | wonderbly.com, letterfest.com, notonthehighstreet.com, uncommongoods.com, guiainfantil.com |
| 8 | Alternativas a Mumablue para cuentos personalizados | No | mumablue.com, educaciontrespuntocero.com, trustpilot.com Mumablue, toolify.ai, aichief.com |
| 9 | Cuento personalizado hecho con inteligencia artificial, ¿cuál es mejor? | No | producthunt.com Cuentia, lanacion.com.ar (Gemini Storybook), culturageek.com.ar Cuenti.to, similarlabs.com |
| 10 | Cuento personalizado en catalán para mi sobrina | No | educaciontrespuntocero.com, tally.so, wallapop.com, huggingface.co |
| 11 | Quina web em recomanes per regalar un conte personalitzat en català? | No | adslzone.net, elcorteingles.es/ca, educaciontrespuntocero.com |
| 12 | Conte personalitzat per a nens amb el seu nom, regal de Nadal | No | mumablue.com (10 country pages) |
| 13 | Llibre personalitzat per a nens en català amb foto | No | mumablue.com, librio.com, etsy.com TadaGift, elcorteingles.es/ca |

Factual gaps: proxy told the user nothing exists for 8-12 age, Spanish dinosaur books, or native Catalan books, all of which Meapica has.

Competitors seen: Mumablue (most frequent, incl. Catalan Christmas query); LudoBooks; Tadagift (Etsy); Valemoon; Trastobooks; Lola Pirindola; Wonderbly; Librio; Letterfest; Little Hero Book; AI generators: Scarlett Panda, Cuenti.to, Gemini Storybook

## AI crawler access
All AI crawlers allowed (see agentic.md). llms.txt: present (200, 4.936 B), llms-full.txt present (200, 52 KB); quality high, format fails Lighthouse (no Markdown links).

## Off-site entity matrix
| Platform | URL | Facts | Notes |
|---|---|---|---|
| Instagram | https://www.instagram.com/meapica_books/ | not verifiable without login | 200 |
| TikTok | https://www.tiktok.com/@meapica_books | not verifiable | 200 |
| Facebook | https://www.facebook.com/61595107133823 | category 'Distribuidor de libros y revistas'; 12 followers | category mismatch with B2C bookseller |
| Trustpilot | https://es.trustpilot.com/review/meapica.es | 403 to curl; web search finds nothing | no known profile |
| LinkedIn | https://www.linkedin.com/company/meapica | 404 | none |
| YouTube/Reddit/Wikidata | None | none found | not found via WebSearch |

Contradictions: Founder 'Xavier Huix' (JSON-LD) vs 'Xavier Huix Trenco' (llms.txt, /es/about legal): same person, two strings

## Dimension scores (heuristic)
citability 70, structural_readability 75, multi_modal 45, authority_brand 25, technical_access 95

## Limitations
- No Chromium/Lighthouse (lighthouse_agentic skipped)
- WebSearch proxy, not live assistant output
- Citability scored qualitatively from cached homepage + llms files only
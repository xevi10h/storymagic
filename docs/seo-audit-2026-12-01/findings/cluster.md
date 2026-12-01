# Keyword & Content Gaps — meapica.es (2026-12-01)

Score: 45/100 (visibility is near zero; structure is good)

## Findings

### 1. [High] Core head terms rank at positions 63-77 on 28-day GSC data; no commercial page is on page 1 for generic queries
- Evidence: GSC 03-11..01-12: 'cuentos personalizados' 46 impr pos 74,0; 'cuentos personalizados para niños' 24 impr pos 68,1; 'cuentos infantiles personalizados' 18 impr pos 77,1; 'cuento personalizado' 21 impr pos 67,9. Total clicks across all queries: 1 (brand). Impression volume is tiny, so the site is not yet competing; head terms are not winnable by Christmas.
- Fix: Do not chase head terms before Reyes. Win long-tail/seasonal intent (Christmas gift, Reyes, Catalan) where GSC shows pos 5-40, and ship title/H1 changes before 10 Dec.
- Effort: Low | Surface: Codebase/CMS
- Verify: GSC positions for the 'cuento personalizado de navidad para regalar' family drop below 20 by 2027-01-05.
- Repo: src/app/[locale]/gifts/christmas (page metadata)

### 2. [High] Catalan SERP is uncontested and Meapica already holds pos 5-10 on several /ca pages but earns 0 clicks
- Evidence: GSC pages: /ca/gifts/christmas 9 impr pos 9,7 (1 click); /ca/gifts/graduation pos 4,7 (3 impr); /ca/blog/gift-ideas-5-year-old pos 5,3 (6 impr); /ca/tools/letter-to-the-three-kings pos 7,2 (3 clicks of 40); /ca/personalized-books/in-catalan pos 58,4 (29 impr). WebSearch 'contes personalitzats' returned no commercial results.
- Fix: Prioritise /ca: rewrite titles/metas of /ca/gifts/christmas, /ca/gifts/tio-de-nadal (pos 17,5, 10 impr), /ca/personalized-books (pos 50,4, 17 impr); add internal links from the letter tool (best ranking page) to them.
- Effort: Low | Surface: Codebase/CMS
- Verify: CTR of /ca/gifts/christmas > 0 after 14 days.
- Repo: src/app/[locale]/gifts/ and src/messages/ca.json

### 3. [Medium] /es/compare is titled generically and misses 'alternativas a Mumablue' / 'Mumablue opiniones'
- Evidence: /es/compare title 'Mejores cuentos personalizados: comparativa 2026'; description lists Meapica, Mumablue, Wonderbly, Hurra Héroes. WebSearch for 'Alternativas a Mumablue' returned Mumablue's own pages and blog posts; no comparison page. GSC shows 0 impressions for /es/compare.
- Fix: Retitle 'Alternativas a Mumablue y comparativa de cuentos personalizados 2026' and add an H2 per competitor with sourced data.
- Effort: Low | Surface: Codebase/CMS
- Verify: Title contains 'Alternativas a Mumablue'.
- Repo: src/app/[locale]/compare/page.tsx

### 4. [Medium] Spanish 'letter to the Three Kings' tool absent from GSC while Catalan version ranks pos 7,2
- Evidence: GSC top pages: /ca/tools/letter-to-the-three-kings 40 impr, 3 clicks. /es/tools/letter-to-the-three-kings and /es/tools/reply-from-the-three-kings not in the 25 top pages. Reyes season ends 6 Jan.
- Fix: Check the /es tool pages for index status in GSC UI (not the sitemaps API); strengthen title/H1 with 'carta a los Reyes Magos personalizada con su nombre'; add a CTA to the Paje Real book.
- Effort: Low | Surface: Codebase/CMS
- Verify: /es tool appears in GSC top pages within 14 days.
- Repo: src/app/[locale]/tools/letter-to-the-three-kings/page.tsx

## Keyword Opportunity Table (25 rows)
Volume and difficulty score: null (not measured). Impressions/positions: GSC 28 days. Note the 8-12 and /ca/gifts rows carry page-level GSC values, not query-level.

| Keyword | Cluster | Intent | Est. difficulty | Opportunity | Impr 28d | Avg pos | Target URL | Source |
|---|---|---|---|---|---|---|---|---|
| cuentos personalizados | head es | commercial | high | medium | 46 | 74.0 | /es/personalized-books | google search console |
| cuento personalizado | head es | commercial | high | medium | 21 | 67.9 | /es/personalized-books | google search console |
| cuentos personalizados para niños | head es | commercial | high | medium | 24 | 68.1 | /es/personalized-books | google search console |
| cuentos infantiles personalizados | head es | commercial | high | medium | 18 | 77.1 | /es/personalized-books | google search console |
| cuento personalizado de navidad para regalar | christmas es | commercial/gift | medium | high | 11 | 38.4 | /es/gifts/christmas | google search console |
| cuento personalizado de navidad | christmas es | commercial | medium | high | 8 | 35.4 | /es/gifts/christmas | google search console |
| cuento personalizado navidad | christmas es | commercial | medium | high | 6 | 54.3 | /es/gifts/christmas | google search console |
| cuento personalizado reyes magos | reyes es | commercial | medium | high | 2 | 27.0 | /es/gifts/three-kings | google search console |
| felicitacion reyes magos personalizada | reyes es | informational/tool | medium | medium | 3 | 84.7 | /es/tools/reply-from-the-three-kings | google search console |
| contes personalitzats | head ca | commercial | low | high | 16 | 63.3 | /ca/personalized-books | google search console |
| contes infantils personalitzats | head ca | commercial | low | high | 13 | 69.8 | /ca/personalized-books/in-catalan | google search console |
| contes personalitzats en català amb foto | ca long-tail | commercial | low | medium | 1 | 54.0 | /ca/personalized-books/in-catalan | google search console |
| carta dels reis mags | reyes ca | informational/tool | medium | high | 1 | 74.0 | /ca/tools/letter-to-the-three-kings | google search console |
| cuentos personalizados para niños baratos | price es | commercial | medium | medium | 2 | 35.5 | /es/personalized-books | google search console |
| meapica | brand | navigational | low | low | 6 | 5.3 | /es | google search console |
| libro personalizado con foto del niño | photo es | commercial | medium | medium | None | None | /es/personalized-books/looks-like-your-child | websearch (no volume) |
| cuento personalizado en catalán | ca es-query | commercial | low | high | None | None | /es/personalized-books/in-catalan | websearch (no volume) |
| alternativas a Mumablue | comparison | commercial | low | high | None | None | /es/compare | websearch (no volume) |
| mumablue opiniones | comparison | commercial | low | medium | None | None | /es/compare | websearch (no volume) |
| regalo bautizo libro personalizado | occasion es | commercial/gift | medium | medium | None | None | /es/gifts/baptism | websearch (no volume) |
| cuento personalizado de dinosaurios | theme es | commercial | low | medium | None | None | /es/themes/dinosaurs | websearch (no volume) |
| cuento personalizado para niños de 8 a 12 años | age es | commercial | low | medium | 12 | 7.2 | /es/personalized-books/8-12 | google search console (page-level, not query-level) |
| cuento personalizado con inteligencia artificial | ai es | commercial/informational | medium | medium | None | None | /es/about | websearch (no volume) |
| tió de nadal conte personalitzat | christmas ca | commercial/gift | low | high | 10 | 17.5 | /ca/gifts/tio-de-nadal | google search console (page-level, not query-level) |
| regal de Nadal conte personalitzat | christmas ca | commercial/gift | low | high | 9 | 9.7 | /ca/gifts/christmas | google search console (page-level, not query-level) |

Recommended actions per row are in cluster.json (recommended_action).

## PAA / questions
Live Google PAA boxes are hidden in WebSearch. Questions are a question-mining fallback from SERP titles (WebSearch, 2026-12-01) and GSC queries ('el mejor regalo para un niño de 5 años'), labelled by source_type. None is a verified live PAA.

- ¿Hasta qué fecha puedo pedir un cuento personalizado para que llegue por Reyes? [inferred_question] -> /es/christmas-delivery (answered: True)
- ¿Los libros personalizados hechos con IA merecen la pena? [autocomplete_or_forum] -> /es/about (answered: partial (/es/about AI disclosure))
- ¿Se puede personalizar un cuento con la foto de mi hijo? [inferred_question] -> /es/personalized-books/looks-like-your-child (answered: True)
- ¿Hay cuentos personalizados en catalán? [inferred_question] -> /es/personalized-books/in-catalan (answered: True)
- ¿Mumablue o alternativas: cuál es mejor? [inferred_question] -> /es/compare (answered: True)
- Quin conte personalitzat en català puc regalar per Nadal o Reis? [inferred_question] -> /ca/gifts/christmas (answered: True)
- ¿Qué regalar a un niño de 5 años por Reyes? [live-observed in GSC] -> /es/blog/gift-ideas-5-year-old (answered: True)

## Competitor snapshot
Selection: Most frequent competitor domains across the 13 baseline + 5 head-term WebSearches (not verified Google organic ranks)

- **Mumablue**: large catalog (calendars, Disney, family, Christmas), blog, 1-2.394 reviews per title; proof: opinion counts per product, Trustpilot, press (Educacion 3.0); tools: avatar builder, 400.000 avatar combinations, no photo; pricing: most books 24,99-34,99 EUR (ex shipping per WebSearch snippet: 'delivery costs not included'); no cutoff dates on catalog page
- **Wonderbly**: large catalog, 8 millones de libros vendidos since 2013; proof: Trustpilot link, Black Friday 25% code; tools: 4-step personaliser, dedication; pricing: from 29,99 EUR; delivery info behind a link
- **LudoBooks**: adult + child titles; proof: named in Que.es and Educacion 3.0; tools: configurator for 1-2 characters; pricing: not retrieved; Catalan, Basque, Galician, English offered per WebSearch

Meapica strengths: native Catalan books; free preview of cover + 3 scenes before paying; stated Christmas/Reyes cutoffs and on-time guarantee; IVA incluido everywhere; Reyes tools (letter + reply, es/ca); dated comparison page
Weaknesses: no reviews/rating shown or off-site; tiny catalog (6 themes + 3 seasonal) vs Mumablue; no backlinks/press (inferred from zero third-party mentions); positions 35-80 on head terms

## Content gap matrix
| Topic | Type | Stage | Priority | Effort | Format |
|---|---|---|---|---|---|
| Reyes: 'carta a los Reyes Magos' tool in Spanish ranks nowhere in GSC while /ca equivalent holds pos 7,2 | existing page under-linked | awareness | P0 | Low | tool page + CTA block |
| Christmas gift intent 'regalar' vs 'cuento de Navidad' (informational stories dominate SERP) | intent mismatch | consideration | P0 | Medium | free short Christmas story excerpt on /es/gifts/christmas |
| Catalan commercial SERP is empty of competitors ('contes personalitzats' returns only educational PDFs) | uncontested | decision | P0 | Low | strengthen /ca/personalized-books and /ca/gifts/christmas titles + 3-5 internal links |
| 'Alternativas a Mumablue' / 'Mumablue opiniones' | comparison | consideration | P1 | Low | retitle + Mumablue section on /es/compare |
| Social proof / reviews | trust | decision | P1 | Medium | Trustpilot + review schema only when real reviews exist |
| Photo vs avatar explainer ('con foto' queries) | FAQ | consideration | P2 | Low | FAQ section |
| Bautizo/first-birthday (age 0-2) vs product range 2-12 | product-fit | awareness | P3 | Low | decision needed |

## Limitations
- WebSearch returns US-biased, non-ranked results; Google SERP positions and live PAA not observable
- Competitor schema not inspected
- LudoBooks, Tadagift, Valemoon not fetched
- Impression counts are very low; statistically thin
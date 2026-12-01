# SXO — meapica.es (2026-12-01)

SXO Gap Score: 58/100 (separate from SEO Health Score)

## Lead finding
Page-type mismatch on the Christmas gift query (HIGH). Details below.

## Findings

### 1. [High] Christmas gift query mismatch: SERP wants stories to read, Meapica serves a product page
- Evidence: For 'cuento personalizado de navidad para regalar' the observed results are existing Christmas stories and lists (Guiainfantil, Planeta de Libros, Diez Minutos, Culturagenial, Consumer); no personalised-book shop appeared. /es/gifts/christmas (1826 words, H1 'Cuento personalizado de Navidad: el regalo con su nombre bajo el árbol') is a commercial gift page. GSC: the family ranks pos 35-54 (8-11 impr).
- Fix: Keep the commercial page but add an above-the-fold readable sample (first scene of a Christmas book, e.g. 'La Nochebuena de Papá Noel') and an HTML 'cuentos de Navidad con su nombre' H2 so the page satisfies both intents. Do not create a separate blog URL cannibalising it.
- Effort: Medium | Surface: Codebase/CMS
- Verify: /es/gifts/christmas contains a visible story excerpt of >=150 words in the first screen-scroll; GSC position improves below 25.
- Repo: src/app/[locale]/gifts/christmas (page + ChristmasEdition component)

### 2. [Medium] Generic head terms: SERP is fragmented (AI tools, editorial, catalogs), none dominated by a pure product category page
- Evidence: 'cuentos personalizados' and '…para niños' results mix AI apps (TalesAI, Tidu, BedtimeStory AI), guides (Educacion 3.0, Guiainfantil) and shops (LudoBooks, Etsy Tadagift, Mumablue). Meapica /es/personalized-books is a category landing, which is a legitimate but minority type. Authority, not page type, is the blocker (pos 68-77).
- Fix: No page-type change needed. Add a short 'cómo elegir un cuento personalizado' section to /es/personalized-books so it also matches the editorial half of the SERP.
- Effort: Low | Surface: Codebase/CMS
- Verify: Section present; H2 includes question wording.
- Repo: src/app/[locale]/personalized-books/page.tsx

### 3. [High] Catalan commercial SERP has no shop result: fastest page-type opening
- Evidence: 'contes personalitzats' SERP is educational PDFs and library lists. /ca/personalized-books ranks pos 50,4 (17 impr) and /ca/personalized-books/in-catalan pos 58,4 (29 impr) despite no commercial competitor. Other Catalan queries named Mumablue (Christmas) and LudoBooks only.
- Fix: Make one /ca page the unambiguous target for 'contes personalitzats' (title and H1 start with it); link to it from every /ca gift page and from the letter tool.
- Effort: Low | Surface: Codebase/CMS
- Verify: Title of target page begins 'Contes personalitzats'.
- Repo: src/messages/ca.json (metadata) and src/app/[locale]/personalized-books/page.tsx

### 4. [Medium] Reyes tools align with SERP type and should feed the product
- Evidence: 'carta dels reis mags personalitzada' SERP = templates and tradition articles; /ca/tools/letter-to-the-three-kings is the same type and ranks pos 7,2 (40 impr, 3 clicks, the best CTR 7,5% of any page except /es). Conversion path: tool -> 'Paje Real por una Noche' book (order by 22 Dec).
- Fix: Add a contextual CTA block in the tool results (es and ca) to the Reyes book with cutoff date; keep the tool free and no sign-up.
- Effort: Low | Surface: Codebase/CMS
- Verify: CTA click events from tool pages recorded in analytics; checkout starts from tool referrer > 0 by 2027-01-05.
- Repo: src/app/[locale]/tools/letter-to-the-three-kings/page.tsx

## SERP vs page type (top 5 commercial queries)
| Query | Meapica target | SERP dominant | Mismatch |
|---|---|---|---|
| cuentos personalizados | /es/personalized-books (and /es home, pos 34) | mixed: AI story generators (TalesAI, Tidu, BedtimeStory AI), editorial guides (Educacion 3.0, Guiainfantil), one brand catalog (LudoBooks), marketplaces | MEDIUM |
| cuentos personalizados para niños | /es/personalized-books | editorial/name-story collections (Guiainfantil), Etsy shop, Mumablue explainer articles, marketplaces blog | MEDIUM |
| cuento personalizado de navidad para regalar | /es/gifts/christmas | existing Christmas short stories and 'best Christmas stories' lists (Guiainfantil, Planeta de Libros, Diez Minutos, Cultura Genial, Consumer) | HIGH |
| contes personalitzats | /ca/personalized-books | educational PDFs, library lists, university papers on tales; zero shops | MEDIUM (but uncontested: no commercial competitor) |
| carta dels reis mags personalitzada | /ca/tools/letter-to-the-three-kings | tradition articles (Nacio Digital, 3Cat), printable templates (Guia Infantil, Zaragoza), one paid personalised-letter service, an app | ALIGNED (GSC pos 7,2) |

## SERP Features & Question Signals
- ai_overview: not observable via WebSearch
- featured_snippet: not observable
- paa: Question-mining fallback (live Google PAA box hidden in WebSearch): see cluster.json paa_and_questions
- video_image_pack: not observable
- local_pack: none expected
- discussions_forums: Xataka article on parents vs grandparents about AI personalised books surfaced for photo query; no Reddit/forum result seen
- related_searches: not returned

## User stories
- As a parent searching 'cuento personalizado de navidad para regalar' I want to see what the story is like before I buy (signal: SERP shows readable Christmas stories, not shops; consideration)
- As a grandparent in Catalonia I want a book written in real Catalan, not translated (signal: Catalan SERP has no shop; only LudoBooks named; consideration)
- As a last-minute Reyes buyer I need a guaranteed delivery date (signal: WebSearch 'llegue antes del 6 de enero' returned only Amazon-style delivery articles; decision)
- As a skeptical parent I want proof others bought and liked it (signal: Competitor results cite Trustpilot 4,3/332 and 2.394 reviews; decision)

## Dimension scores (/es home)
{"page_type": 9, "content_depth": 11, "ux_signals": 11, "schema": 13, "media": 9, "authority": 3, "freshness": 9, "evidence": "Home /es: extracted 1.756 words w/o JS, FAQ+Product+Offer+Org JSON-LD with IVA incluido, Christmas hero with cutoff; media from supabase storage covers; authority near zero (no reviews, 1 GSC click); freshness current (Nov-Dec offer dates)."}

## Personas (each /100)
- Gift buyer (parent/aunt, 30-45): 75 (R21 C22 T12 A20). Strong on price/IVA/cutoff; weak on proof. Add reviews when real.
- Last-minute Reyes buyer: 78 (R22 C22 T14 A20). Cutoffs clear; keep dates current daily to 22 Dec.
- Catalan-first grandparent: 70 (R20 C20 T12 A18). /ca pages exist; titles need the head term.
- AI-skeptic parent: 64 (R18 C18 T13 A15). AI disclosure exists on /es/about; surface 'hecho con IA' honesty on landing pages (Xataka criticism seen in SERP).

## Limitations
- No rendered DOM or screenshots (no Chromium); UX scored from extracted text, JSON-LD and headings
- WebSearch does not expose Google ranking order; SERP type consensus is estimated from retrieved result sets, and per-result page-type taxonomy was applied by title/URL
- PAA and AI Overview not observable
- Persona scores are heuristic
# Product Specification

## Book Format

| Attribute | Value |
|-----------|-------|
| Size | 20×20 cm square (Gelato photobook 200×200 mm), 4 mm bleed |
| Pages | Cover + 30 inner pages; the Gelato inside file also carries the 2 pastedowns glued to the boards (32 pages, pageCount 30 — same as Teo's printed book, order 34d619c2) |
| Binding | Softcover or hardcover (Gelato); PDF-only format too |
| Interior | Full colour, 170 g coated paper |
| Print partner | Gelato (print-on-demand; we ship Spain península + Baleares)
| Print location claim | "Impreso en Europa" / "imprès a Europa" / "printed in Europe" / "imprimé en Europe" everywhere (decision 2026-09-30: Gelato prints >85 % of orders in the destination country but may route to other hubs, some outside the EU — never "en la UE" nor "en España"). "Hecho en Barcelona" stays. Shipping destination is still Spain only |
| Returns / defects | Personalised goods: no right of withdrawal (art. 103 c TRLGDCU), no returns. Free reprint of any book that arrives with a printing/manufacturing defect or damaged in transit (customer writes in with a photo). Shown in the paywall right under the pay button for printed formats (`trustReprint`, `SHOW_REPRINT_GUARANTEE = true`, 2026-10-03), landing FAQ `landingFaq.returnsA`, purchase FAQ, terms section 5, shipping page (2026-09-30). **On-time guarantee (2026-11-21)**: printed book ordered by the Christmas cut-off (10 Dec by formula; 2026 closed early on 7 Dec via `CUTOFF_OVERRIDES` after the Gelato stall, home by 24 Dec) or the Reyes cut-off (22 Dec by formula; 2026 closed early on 16 Dec via `CUTOFF_OVERRIDES` because Gelato's own estimate for orders from 14 Dec ends on 7 Jan; home by 5 Jan) to península/Baleares that arrives late → refund of that order (book kept, claim within `DELIVERY_GUARANTEE_CLAIM_DAYS` = 30 days of 24 Dec / 5 Jan by email; not for wrong addresses or failed delivery attempts). Replaced the "si no os encanta" refund of 2026-11-17 |

## Book Layout (30 inner pages — implemented, `src/lib/pdf/layout.ts`)

| Page(s) | Content |
|---|---|
| Cover | Front: the child's name + title at the top over the cover art (no logo); spine title (hardcover); back: synopsis + brand |

**World cover art (2026-11-28):** all 13 worlds have a full painted watercolour scene with no child. The 10 all-year covers are `public/images/templates/<id>-v2.jpg`, painted by `scripts/generate-cover-art.mts` (gpt-image-2.5-sunburst high, the Christmas cover as the style reference, ~$0.06 each). They replaced the flat Recraft vignettes. `LiveCover` always draws template art with the printed front's look: the title at the top in white over a soft shade, like the real cover.
| 1 | Title + dedication (right page alone). Scales with the book's body type (`planTitlePage`): the parent's dedication prints at the body size, never below 14 pt, when it fits (Júlia 20.25 pt, Leo 14 pt), with the title (up to 36 pt), name and ornaments scaled alongside. Long dedications (max 500 chars, API + editor) step the page down; the worst case, 500 chars in 5 paragraphs plus a long sender, prints at about 11 pt |
| 2–25 | 12 scenes, one spread each: full-bleed illustration (left) ↔ text page (right); panoramas across both pages. The scene title prints ONCE per spread — on the text page; it goes on the art (bottom gradient) only when the facing page has no heading (bridge page, text under a secondary illustration) and never on `full_illustration` pages. The old split layouts (78 % art band + cream strip repeating the title) are retired (2026-09-29): split scenes print full bleed, and new books render them square (`frameForScene`); older books' 2432×1904 split art cover-crops 22 % horizontally (233 dpi, soft-dpi warning only) |
| 26 | "The End" + closing line (`planFinalPage`): closing line at least at the body size (Júlia 23.5 pt, Leo 16 pt), "Fin" as a display word (26–36 pt) |
| 27 | "About the reader" — print-size hero portrait of the child + age, favourite colour, etc. |
| 28–29 | Illustrated adventure map + age-adapted "busca y encuentra" game (2-4: 4 items · 5-6: 6 items + follow the path · 7-12: 8 items + 3 questions, answers upside down). Books made before 2026-09-28: Meapica endpaper spread |
| Pastedowns | First + last page of the Gelato inside file (glued to the boards) and the digital book's endpapers: the Meapica endpaper — theme-tinted light paper with a calm scattered lattice of sparkles, crescent moons, small gold stars and dots (solid inks, no transparency; `EndpaperPage`) |
| 30 | Colophon + QR to meapica.es (left page alone) |

Per-book print edits (2026-12-29, order 063527f1): an operator can set `stories.generated_text.printOptions` = `{ hideReaderDetails?, hideColophon? }`. `hideReaderDetails` prints p27 with the portrait only (no name, age, city, traits); `hideColophon` prints the endpaper pattern on p30 (no QR, no referral discount). The page count never changes. Only the PDF renderer (`src/lib/pdf/book-template.tsx`) reads it; the web book viewer still shows both pages.

Body type grows with the reader's age band (2-4: 17 pt · 5-6: 15.5 · 7-9: 13 · 10-12: 11.5) and the LLM's word budgets are calibrated to fit at that size (docs/generation-pipeline.md). Young books then GROW their type to fill the page (2-4 up to 24 pt, 5-6 up to 19 pt): one size per book, the largest at which every body block fits (text pages, text under a secondary illustration, panorama text — which must stay on its gradient). Titles, ornaments and bridge text scale along; text blocks sit on the optical centre; centred text is set with balanced lines and no paragraph ends on a lone word. Reference: Júlia (3) prints at 21.5 pt, limited by her 4-line panorama.

## Narrative Structure (Block-Based, Age-Adaptive)

Always 12 content slots × 2 pages = 24 content pages. Slots are either "scene" (full narrative) or "bridge" (atmospheric transition). The mix depends on the child's age.

### Narrative Blocks

| Block | Name | Purpose |
|-------|------|---------|
| 1 | MI MUNDO | Who I am, where I live, what I love — the reader recognizes themselves |
| 2 | LA LLAMADA | Something changes, the adventure world opens |
| 3 | EL CAMINO | The journey — discoveries, friends, wonders |
| 4 | LA PRUEBA | The great challenge + overcoming it |
| 5 | VOLVER A CASA | Return transformed, carrying the lesson |

### Age-Based Adaptation

| Age Range | Scenes | Bridges | Words/Scene | Text Style | Illustration Style |
|-----------|--------|---------|-------------|------------|-------------------|
| 2-4 years | 8 | 4 | 50-80 | Simple sentences, onomatopoeia, repetition, sensory | `child_book` — watercolor, big shapes |
| 5-7 years | 10 | 2 | 100-140 | Playful dialogues, humor, wonder, mild suspense | `child_book` — detailed backgrounds |
| 8-12 years | 12 | 0 | 150-200 | Rich prose, inner monologue, metaphors, complex emotions | `hand_drawn` — editorial, cinematic |

### Bridge Pages

Atmospheric transitions between narrative blocks. One evocative sentence (max 25 words) + mood illustration. Examples:
- "Pero algo estaba a punto de cambiar..."
- "Y entonces, el mundo se llenó de estrellas."
- "Nadie imaginaba lo que vendría después."

For ages 2-4, bridges also serve as parent reading pauses.

### Early-reader books ("primers lectors", 2026-11-19)

Per-book flag `generated_text.earlyReader = true` for children learning to read. The story text is stored in capitals with very short sentences (max ~15 words per page, title included); with the flag, **every fixed string of the book also prints in capitals** (title page "for …" line and name, final page "created especially for …" + "The End", hero card label/name/age/colour/interests, map panel headings, colophon + referral lines, cover subtitle/name, default synopsis), in all 4 locales, in the web viewer (owner preview, share link) and in the print/digital PDFs. The Catalan personal article moves to the name line ("UNA AVENTURA PERSONALITZADA PER A" / "L'ARAN") so "l'" never ends a line alone. Helpers: `capsFor` + `titleForName` in `src/lib/book/print-text.ts`; check `npx tsx --tsconfig tsconfig.json src/lib/book/early-reader.check.mts`. No creation-flow option yet: support sets it on a copy of the customer's book (first case: Gemma / Aran, story 9a5f85aa, adapted from 47283b82 via `story_decisions.adaptedFrom`). The map game labels come from `imageAssets.mapGame`; seed them in capitals before purchase (the pipeline reuses a stored game).

## Story Templates (10 templates)

Each template is identified by an English slug and is backed by a branching story-tree in `src/lib/story-trees/` (14 nodes / 39 options / 4 locales each). The template is chosen as the first fork ("world" beat) of the adventure path.

| Slug | Title | Theme |
|------|-------|-------|
| `space` | La Gran Aventura Espacial | Space travel, planets, alien friends |
| `forest` | El Bosque Mágico | Fantastic animals, nature, ancient trees |
| `pirates` | Piratas del Mar de [city] | Pirate adventure, hidden treasure |
| `dinosaurs` | Dinosaurios | Prehistoric world, dino friends |
| `superhero` | Superhéroe por un Día | Save the city, hidden superpowers |
| `chef` | El Chef Más Pequeño del Mundo | Magical kitchen, living ingredients |
| `castle` | Castillo | Medieval castle, knights and quests |
| `safari` | Safari | Wild savanna, animal expedition |
| `inventor` | Inventor | Workshop of fantastical inventions |
| `candy` | Candy | Sweet land of candy and confectionery |

### Seasonal worlds (2026-10-26)

A seasonal world lives in `STORY_TEMPLATES` with `seasonal: true` and an optional window `availableFrom` / `availableUntil` ("YYYY-MM-DD", Europe/Madrid, inclusive). It is **not** one of the 10 worlds: every count, catalog, SEO list and age range uses `EVERGREEN_TEMPLATES` (`compare.ts`, `JsonLd`, `BookCollectionData`, `product-facts` AGE_MIN/MAX, `seo-landing.featuredTemplateIds` → by-age).

| Slug | Title (es / ca) | Window | Theme |
|------|-------|--------|-------|
| `reyes` | Paje Real por una Noche / Patge Reial per una Nit | until **6 Jan 2027** (bump `availableUntil` every season) | Night of 5 Jan: Melchor, Gaspar and Baltasar have a problem (sleepy camels / runaway map / split sack) and name the child Royal Page to deliver before dawn. Ages 2–8. Folk tradition only. |
| `christmas` | La Nochebuena de Papá Noel / La Nit de Nadal del Pare Noel | until **6 Jan 2027** (added 2026-11-17) | Christmas Eve: a tiny reindeer (Avellana) lands on the balcony with a note from Papá Noel, the Christmas magic is broken (giddy compass / reindeer Farolillo lost his glow / wrap-it-all machine), the adventure happens at the North Pole and ends in bed on Christmas morning. Ages 2–8. Secular folk tradition only. |
| `tio` | El Tió de Nadal se ha perdido / El Tió s'ha perdut | until **6 Jan 2027** (added 2026-11-17) | Three days before Christmas the family's Tió has wandered off (orange-peel trail to the pine forest / stick-leg prints to the frozen stream / firewood cart to the Christmas fair); the child brings it home for the caga tió. Ages 2–8. Catalan folk tradition, no nativity content. |

- **Availability gate** `isTemplateAvailable(id|config, today = templateToday())` (`src/lib/create-store.ts`; `templateToday` = `spainToday()`, in dev the browser honours `?now=YYYY-MM-DD`). Applied ONLY at entry points: the world list (`getRecommendedTemplates`: hidden outside the window, listed first inside it, never takes the "Para su edad" badge), the `?template=` deep link (falls back to the normal list), a restored draft (selection + path cleared), `POST /api/stories` (410 `template_unavailable`, the create page shows `crear.errors.templateUnavailable` and returns to the world list) and the FIRST checkout `POST /api/checkout` (410 `template_unavailable`, preview page shows `crear.preview.templateUnavailable`). Never gated: `getTemplateConfig`, generation, fulfilment, PDF/downloads, dashboard, and **reorders** of a paid book (another printed copy is a reprint, not a new sale).
- **Paywall:** printed Reyes orders get the same season promise as any book (`useArrivalPromise` since 2026-11-09: "A tiempo para Reyes" + cut-off, then "Impreso ya no llega… El PDF sí" until 5 Jan). On 6 Jan the season banner is over, so the paywall shows only the normal delivery window (no explicit "won't arrive for Reyes" line).
- **Featured (2026-11-17, approved design "Meapica Navidad 2026"):** the world picker shows available seasonal worlds in their own row first ("Cuentos de Navidad · Solo hasta el 6 de enero", 3:2 art, badge "Nuevo" for christmas/tio and "De temporada" for reyes, "Impreso a tiempo si lo pides antes del …" from `earliestPrintedCutoff`), then "Todo el año"; seasonal worlds are listed in calendar order (christmas, tio, reyes = their order in `STORY_TEMPLATES`). The home season block shows the three worlds as cards opening `/create?template=<id>&from=home`, with the gift guides and the delivery page as links under them; during the season the hero title is `hero.titleSeason` with a holly sprig on the cover, and the season banner is pine green (`--season`).
- **Papá Noel and the Tió also have a fixed look** (`TEMPLATE_FIXED_CAST.christmas` / `.tio`; name matching works within the member's own kind, so "el tío Pepe" never becomes the Tió and an elf never becomes Papá Noel; `group` is optional and only reyes has one).
- **The Three Kings look the same in every book:** `src/lib/ai/template-cast.ts` (`TEMPLATE_FIXED_CAST.reyes`) — canonical ids/labels/visuals (Melchor: white beard, crimson + gold, ermine; Gaspar: auburn beard, emerald + gold; Baltasar: a Black man, short black beard, purple turban under a sapphire crown, royal blue + purple). The Book Plan prompt gets a FIXED CAST section and `normalizeBible` overwrites whatever the model wrote (by id, else by name for people; a single "Three Kings" group entry gets all three looks), so sheets, scenes, the frozen `imagePlan`, the final run and the QA judge use the same bytes.
- Assets: covers `public/images/templates/christmas.jpg` and `tio.jpg` were painted with the book's own engine (gpt-image-2.5-flare medium, watercolour style; Recraft drew a child instead of the Tió), the prompts are kept in `scripts/generate-template-images.mjs`; path art `public/images/path/{christmas,tio}/` (`scripts/generate-path-art.mjs`, `AUTO_PROMPT_TREES`). Reyes: cover `public/images/templates/reyes.jpg` (Recraft until 2026-11-17, then repainted in the same watercolour style as the two Christmas covers; feed images rebuilt), path art `public/images/path/reyes/` (`scripts/generate-path-art.mjs`, 39/39 since 2026-10-27; a missing seed falls back to the gradient + icon card).
- Check: `npx tsx src/lib/story-trees/trees.check.mts` (every tree valid; every seasonal world 39 options in 4 locales with path-art descs free of people or lettering (per-world people regex `SEASONAL_PEOPLE`), windows, evergreen count = 10, Kings / Papá Noel / Tió fixed casts).

## Personalization Variables (Customer Input)

| Variable | Type | Required | Description |
|----------|------|----------|-------------|
| `child_name` | string | Yes | Child's name, stored in display form (`formatChildName`: "xavi" → "Xavi") |
| `gender` | enum | Yes | "boy" / "girl" / "neutral" |
| `age` | number (1-12) | Yes | Child's age |
| `hair_color` | string | Yes | Hair color/style |
| `skin_tone` | string | Yes | Skin tone |
| `eye_color` | string | Yes | Eye color |
| `interests` | string[] (up to 4) | No | Legacy field: the current create flow does not ask for it (always `[]`). Public copy must not claim the story uses interests, dreams, pets or favourite food (claims sweep 2026-10-02). |
| `city` | string | No | Optional "¿Dónde vive?" on screen 1 (2026-11-16, max 40 chars, trimmed). Only two readers: the Book Plan brief (the story opens there; empty → the child's home and street, no invented or named town) and the printed hero card (p27 "5 años · Sabadell", as before). Never sent to prepare, analytics or email. |
| `favorite_color` | string | No | Favourite colour (hex of `FAVORITE_COLORS`, asked on screen 2, optional). Leads the whole book palette — accents, titles, ornaments, tinted text pages, endpapers, cover/spine deep tone — in print and web (`src/lib/template-colors.ts`), plus the Character Bible jacket. Null → neutral warm palette. |
| `favorite_companion` | string | No | Legacy field: not asked by the current create flow (`future_dream` likewise). |
| `sender_name` | string | No | Gift sender's name (if it's a gift) |
| `custom_dedication` | string | No | Custom dedication message |
| `template_id` | string (slug) | Yes | Selected story template (space / forest / pirates / dinosaurs / superhero / chef / castle / safari / inventor / candy) |
| `photo` | image | No | Child's photo, behind `NEXT_PUBLIC_PHOTO_UPLOAD_ENABLED` (on in prod since 2026-11-08). Requires the parent/guardian consent checkbox (`crear.photo.*`). Since 2026-11-09 the photo is turned straight into the child's illustrated portrait (`POST /api/characters/photo-portrait`, photo = only identity reference) and deleted seconds later; the parent sees the drawing in the protagonist circle before continuing (no trait selectors). The traits for the Character Bible / story text are read FROM THE DRAWING (one vision call restricted to the builder ids), never from the photo. The drawing anchors the character sheet, the preview and the final book; the book never uses the photo. Hourly purge guarantees < 24 h. |

### Child photo — privacy promise (2026-09-27)
- Public copy (2026-11-09): "La borramos en cuanto lo creamos (y siempre en menos de 24 h)". The creation flow names no third party (checkbox, explainer and «Más información»); the processor (OpenAI Ireland Ltd.), its 30-day abuse logs and no-training are disclosed in the privacy policy (art. 13 GDPR). Privacy policy section 8 "Fotos de menores" (`legal.privacy.section8*`).
- Consent record per photo (`photo_consents`: user, time, `PHOTO_CONSENT_VERSION`, locale), kept after deletion as proof. Bump `PHOTO_CONSENT_VERSION` whenever the `crear.photo.checkbox` copy changes.
- Withdrawal: email to hola@meapica.es, or «Probar con otra foto» while a photo is still stored (`DELETE /api/characters/photo`) → deleted immediately.
- Privacy section 8 (rewritten 2026-11-09) states the exact processing: browser downsizing, EXIF/GPS strip, private Supabase bucket, sent right after the upload to OpenAI Ireland Ltd. (processor) to draw the portrait the parent sees before continuing, deleted when the drawing is ready (usually < 1 min) and always < 24 h (hourly job), story traits read from the drawing and not from the photo, no facial recognition/biometrics, OpenAI abuse logs up to 30 days (longer only if the law requires or its safety systems flag it), the drawing and the sheet kept privately with the book (deleted on account erasure; guests without a purchase after 30 days idle), withdrawal by email (the photo only lives seconds).
- Pending before enabling: DPIA/EIPD and OpenAI DPA (steps in `docs/stack.md` › Child photo mode). Controller NIF/address are already in section 1.
- **Every public photo claim follows `isPhotoUploadEnabled()` (2026-11-07).** While off: privacy sections 2, 4, 5 and 8 render their `section{n}TextNoPhoto` sibling (no photo is asked for or processed; section 8 says so), the ad landings' step 1 (`AD_LANDING_COPY.steps`) and the home's `steps.look` name only the traits, and `/about`, `/llms*.txt` and the likeness guide state the no-photo truth. Turning the flag on (a rebuild, it is `NEXT_PUBLIC_`) switches all of them back to the photo wording at once. The Meta ad «Una foto suya…» is outside the code: edit or pause it while the flag is off.

## Upsells & Add-ons

| Product | Price | Contents |
|---------|-------|----------|
| Pack Aventura Artesanal | +12.90 EUR | Personalized character letter + matte stickers + wooden bookmark |
| Digital PDF (instant) | +5 EUR | Immediate PDF version of the book |
| Second copy (discounted) | +15 EUR | Additional softcover copy |
| Collection discount | 3 books = -20% | Encourage multi-purchase / saga adoption |

Live today: extra copy only (hardcover 29,90 € / softcover 19,90 €, same format, printed at the same time; shown on the paywall as one checkbox line "Otro ejemplar para los abuelos"). After purchase, "Comprar otra copia" in My Orders sells a printed copy of a finished book (a second PDF of the same book is refused). Post-purchase offers (decided server-side in `src/lib/upsell.ts`, recorded in `orders.offer`): **PDF → papel** for PDF buyers, the 9,90 € PDF deducted (hardcover 40,00 € / softcover 25,00 €, IVA incluido, no time limit; shown in the orders tab, on the finished book and in the `book_ready` email); **"¿Una para los abuelos?"** for printed buyers, extra-copy price 29,90 / 19,90 € (IVA incluido) for 60 days after that order, shipped separately (orders tab + `delivered` email); after that, the normal price (34,90 / 49,90 €). Plus ONE reminder email 7 days after a PDF becomes ready ("¿Y si {nombre} tuviera su cuento en papel?", labelled "Oferta"), only if the upgrade is still eligible; cron `/api/cron/upsell-reminders` daily 08:00 UTC, skipped for good after day 10. **LSSI art. 21.2:** every checkout shows an unticked "No quiero recibir ofertas sobre mis libros por email" (`orders.marketing_opt_out`; orders from before it existed are NULL = never offered = no commercial content at all); every commercial block/email carries an unsubscribe link (`/unsubscribe`, confirm button, RFC 8058 one-click) and is omitted for opted-out or suppressed recipients (`email_suppressions`), while the transactional part is still sent. The Pack Aventura is off (`ADDON_ENABLED`), no collection discount.

All prices above (and the base book prices) are final VAT-inclusive consumer prices (B2C). Stripe Prices use `tax_behavior: inclusive`; the UI always shows "IVA incluido" next to the amount.

## Illustration Style Guide

**Visual style (consistent across all 12 illustrations):**
- Children's book illustration, soft watercolor textures
- Warm pastel color palette
- Whimsical and dreamy atmosphere
- Rounded shapes, gentle lighting
- Inspired by Oliver Jeffers and Beatrice Alemagna
- High quality print resolution (300 DPI minimum)
- Square format, 21x21cm, full bleed
- NO text in illustrations (text is overlaid separately in layout)
- Leave space for text overlay (position varies by scene)

**Character consistency:**
- Same proportions across all scenes (cartoon style, big expressive eyes)
- Clothing changes only when narratively justified
- Emotional expressions must match scene context
- Character must be recognizable by physical attributes across all pages

## Christmas / Reyes 2026 surfaces (2026-11-10)

- **Home in season (2026-11-28):** the hero turns into the pine snow band (`.season-snow` in `globals.css`): light text, the example cover becomes the Christmas world art («La Nochebuena de Papá Noel») and, once Nochebuena's printed cut-off passes, the Reyes art (`Hero` `season` prop = `seasonBanner(today).occasion`), caption `hero.coverCaptionSeason`. In season the order is hero → Christmas block → Advent band → "Cómo funciona". Dev: `?now=YYYY-MM-DD` reaches the home too.
- **Advent band on the home** (`src/components/advent/AdventHomeBand.tsx`, es + ca, from `ADVENT_ANNOUNCE_FROM` to 23 Dec): H2 = `advent.h1`, a teaser before the 1st / "Hoy se abre la puerta {n}" after, 12 doors (doors 13-24 from the 13th; open doors show their art, locked doors pine with gold numbers), CTA to `/advent` (the sign-up, consent and double opt-in stay only there). Copy `advent.homeBand`. The `/advent` page hero sits on the same pine band and its locked doors are pine too.
- **SEO landing hero cover** shows the example name («La aventura de Noa») instead of the empty-name title, which ran into busy art.
- **Home block** (`src/components/seasonal/HomeSeasonBlock.tsx`, before "Cómo funciona" in season): H2 "Cuentos personalizados para regalar en Navidad y Reyes" and three link cards to `/gifts/christmas`, `/gifts/three-kings` and `/christmas-delivery`, each with this season's printed order-by date (10 Dec / 22 Dec, from `earliestPrintedCutoff`; once a date passes the card shows "PDF Digital · Siempre a tiempo"). Copy in `seo.home.season` (server-only namespace, 4 locales). Renders nothing outside 1 Nov – 5 Jan. **Temporary: remove in January 2027** (one import + one line in `src/app/[locale]/page.tsx`, the file, the messages).
- **Reyes page = "Cuento personalizado de Reyes Magos"** (`/[locale]/gifts/three-kings`): es title "Cuento personalizado de Reyes Magos para niños | Meapica", H1 "Cuento personalizado de Reyes Magos con su nombre y su cara" (ca "Conte personalitzat de Reis…"). While the seasonal world is on sale (`isTemplateAvailable("reyes")`, until 6 Jan) the page leads with it: hero cover of the Reyes world, the block `SeasonalEdition` (`src/components/seo-landing/SeasonalEdition.tsx`, generic since 2026-11-17: story «Paje Real por una Noche», ages, "Se puede pedir hasta el 6 de enero", hardcover and softcover price each with "IVA incluido", CTA `/create?template=reyes`) and the Reyes card first in the worlds grid. After 6 Jan all three disappear by themselves and the page is the evergreen gift page again. Copy: `seo.gifts.three-kings.edition`.
- **Christmas page editions (2026-11-17):** while on sale, `/[locale]/gifts/christmas` leads with the Papá Noel world (hero, first card) and shows two `SeasonalEdition` blocks, Papá Noel (`seo.gifts.christmas.edition`) then Tió (`seo.gifts.christmas.editionTio`), each with the story, ages, "hasta el 6 de enero", both printed prices with IVA incluido and a CTA to its world. They are also the landing page of their Merchant feed items.
- **en / fr are `noindex, follow`** and out of hreflang and the sitemap until January 2027 (we only ship to Spain): `NOINDEX_LOCALES` in `src/lib/seo-index.ts`, see `docs/stack.md` › Search.
- **Internal anchors to the home:** the gifts hub intro links to the home with "cuentos personalizados para niños" (es), and the themes hub intro with "cuentos personalizados" / "contes personalitzats" (es, ca), so the hubs stop competing with the home for the head terms.
- **Merchant feed:** one item per story world with a landing page and printed format + the Reyes edition (17 items in season), see `docs/stack.md` › Product feeds.

## Christmas / Reyes delivery deadlines (block D, 2026-09-29)

- **Page** `/[locale]/christmas-delivery` ("¿Llega a tiempo para Reyes?", es/ca/en/fr, copy in `christmasDelivery` messages): live countdown to the nearest printed cut-off, last order date per format (tapa dura, tapa blanda, PDF) for Nochebuena (24 Dec) and Reyes (5 Jan), península + Baleares (Canarias/Ceuta/Melilla not served, stated), how dates are calculated (honest "estimates" copy), PDF fallback, FAQ (FAQPage JSON-LD), breadcrumb JSON-LD, OG image, sitemap entry. ISR hourly; countdown re-evaluated client-side every minute (Spain time).
- **Date logic** in `src/lib/shipping.ts` (`giftSeason`, `formatDeadlines`, `nextPhysicalCutoff`, `seasonBanner`, `spainToday`): cut-off = deliver-by − max delivery days − `PEAK_BUFFER_DAYS` (10 Dec for Nochebuena, 22 Dec for Reyes). `CUTOFF_OVERRIDES` can only close a cut-off earlier, keyed by deliver-by date: 2026-12-08 owner decision closed Christmas 2026 on 7 Dec because Gelato's Spanish printers stopped shipping on 01-02 Dec (printed books promise Reyes, Christmas = PDF); 2026-12-17 owner decision ended the Reyes promise with the orders of 16 Dec (Gelato estimated 28 Dec – 7 Jan for orders from 14 Dec): from 17 Dec printed books stay on sale with no on-time promise or refund guarantee, the copy says "no garantizamos que llegue para Reyes" and points to the instant PDF. `earliestPrintedCutoff(today, occasion, { formula: true })` ignores the overrides for sales windows that are not an arrival promise (Pack Reyes keeps 22 Dec). Remove the entries after the season. A season runs 6 Jan → 5 Jan (rolls over on 6 Jan). Check: `node --experimental-strip-types src/lib/shipping.check.mjs`.
- **Site-wide banner** (`src/components/seasonal/SeasonalBanner.tsx`, rendered by the marketing `Navbar`): visible 1 Nov – 5 Jan, shows the nearest open cut-off, then promotes the PDF once no printed book arrives; hidden on the page itself; dismissible per message (localStorage `meapica.seasonBanner.dismissed`, try/catch + in-memory fallback).
- **Dev preview**: append `?now=YYYY-MM-DD` to any page (ignored in production).
- Linked from the footer and the `gifts/christmas` + `gifts/three-kings` SEO pages.
- **Paywall delivery line** (2026-09-30): `deliveryWindow(today, format)` in `src/lib/shipping.ts` = the customer promise (`PROMISED_BUSINESS_DAYS`, 7–10 business days, not the measured Gelato days; `DELIVERY_WINDOW_OVERRIDES` widens it for orders in a date range when the printer's own estimate is longer: 2026-12-14 → 2027-01-10 = 7–12 business days, matching Gelato's 28 Dec – 7 Jan) counted from the day after the order, skipping weekends and Spanish national holidays (1/1, 6/1, Good Friday, 1/5, 15/8, 12/10, 1/11, 6/12, 8/12, 25/12). Shown per format next to the CTA as "Llega entre el X y el Y (fecha estimada)"; from 1 Nov it sits inside the order step's "llega a tiempo" card (see Order step, 2026-11-09) with the selected format's cut-off linking to this page.

## Free Reyes printables (`/tools`, es + ca only, 2026-10-02)

SEO, link-earning and brand for Christmas/Reyes: two free A4 PDFs, no sign-up, no email gate, zero generation cost.
- **Routes** (English slugs, Spanish/Catalan content): hub `/[locale]/tools`, `/[locale]/tools/letter-to-the-three-kings` ("Carta a los Reyes Magos para imprimir" / "Carta als Reis d'Orient per imprimir"), `/[locale]/tools/reply-from-the-three-kings` ("Respuesta de los Reyes Magos" / "Carta dels Reis als nens"). Only `es` and `ca`: `/en|fr/tools/*` are 404, not in the sitemap; hreflang es + ca + x-default (es); the language switcher sends en/fr to `/gifts/three-kings`.
- **Carta a los Reyes** (`LetterTool`): child's name + a portrait from the pre-rendered watercolour avatar matrix (compact "Créalo tú" picker: gender, age band, skin, hair colour, hairstyle with live thumbnails, glasses, freckles; no photo, no AI). Optional printed age; layout "Sí, con líneas" (writing lines) or "Aún no, para dibujar" (three drawing boxes for 2–5-year-olds). The page: "Este año me he portado…" tick boxes + best thing, "Me gustaría…" 1–3, "Para otros niños y niñas pido…", drawing box, sign-off with the name + signature line. Live paper preview on desktop.
- **Respuesta de los Reyes** (`ReplyTool`): name, portrait (gender drives the grammar), up to 3 achievements (12 presets), an optional own line ("has aprendido a…"), an optional challenge (10 presets), when it is read (5 Jan evening / Reyes morning, changes the text), optional P. D. The letter is composed from hand-written royal-voice templates (`src/lib/tools/reply-templates.ts`, several variants per section, native es and native ca: Carter/Patge Reial, "en Melcior", comma salutation); "Otra versión del texto" rotates the variants; the preview shows exactly the printed text. PDF: double frame, three crowns, portrait medallion, seals + signatures of Melchor/Melcior, Gaspar, Baltasar (vector ornaments, no images besides the portrait).
- **Privacy:** PDFs are rendered in memory by `POST /api/tools/pdf`; nothing is stored, names never logged (stated on the page and in the FAQ).
- **Opt-in:** unchecked "Avísame antes de la fecha límite de Reyes" + email → `/api/newsletter` with `source: "reyes_reminder"` and the locale (consent to that reminder only, stored in `reyes_reminder_consent_at` so it never overwrites a footer newsletter consent or vice versa).
- **Reyes reminder email (2026-10-22):** ONE email per opt-in, es/ca (subscriber locale, fallback es), sent by the daily cron `/api/cron/reyes-reminders` from 5 days before the printed Reyes cut-off until the cut-off itself (2026: 17-22 Dec; `REYES_REMINDER_LEAD_DAYS` + `reyesReminderWindow()` in `src/lib/shipping.ts`). An opt-in after the 17th gets it the next morning; an opt-in after the cut-off never gets it. Content: the cut-off date, "península y Baleares", free preview before paying, "Impreso desde 34,90 €, IVA y envío incluidos", CTA "Crear su cuento" → `/[locale]/create` with `utm_campaign=reyes_reminder`. Commercial label (kicker "Recordatorio de Reyes" + footer with the seller), unsubscribe link + List-Unsubscribe one-click; suppressed addresses are skipped. Consents only count for the running season (from 6 Jan); a new opt-in in a later season gets that season's email.
- **Content:** ~800–1000 words per page and locale (how to write it with children, ideas by age, delivery: buzón real / paje / cartero real / cabalgata; ca: Carter Reial, Patge Reial, Cavalcada, carbó de sucre, tortell), FAQ (FAQPage JSON-LD) + BreadcrumbList, OG images, soft book band (Reyes printed cut-off from `orderCutoffs`, PDF fallback after it, prices with "IVA incluido"/"IVA inclòs", "Crear el libro de {name}" carrying the typed name to `/create?name=`). No mobile sticky CTA on these pages (the download is the one primary action).
- **Links in:** footer "Carta a los Reyes para imprimir" (es/ca), `/gifts/three-kings` hero, `/christmas-delivery` PDF aside, `/llms.txt`. Links out: the other tool, hub, `/gifts/three-kings`, `/christmas-delivery`, `/blog/three-kings-gift-ideas`.
- **Product analytics (PostHog, consent-gated):** funnel landing → `create_step` 1-6 → generate → preview → InitiateCheckout → Purchase, heatmaps and session replays with the child's data masked (see docs/stack.md › PostHog).
- **Cookieless funnel (Vercel Web Analytics, every visitor):** landing_view → cta_click → create_step 1-6 (+ photo_uploaded) → preview_requested → preview_shown → checkout_started, split by `source` meta / other, so the Meta ad drop-off is visible without cookie consent. Read with `node scripts/vercel-funnel.mjs` (see docs/stack.md › Vercel Web Analytics).
- **Channel attribution (no cookies, 2026-10-19):** every new story records the channel of the visit that created it (UTM campaign, referring site such as Instagram/TikTok/Google, ad-click type, landing page), so `scripts/growth-funnel.mjs` shows stories → previews → checkouts → orders per source and per campaign. Works whatever the cookie choice; nothing is stored on the visitor's device. Lost if the visitor reloads or comes back in a new tab before creating the book.
- **Analytics (consent-gated `trackEvent`):** `ToolDownload` (GA4 `tool_download` with `tool`, Meta `trackCustom`), `Lead` (GA4 `generate_lead`, `lead_source=reyes_reminder`) on opt-in.

## Guide pages: Catalan, likeness, comparison (SEO/GEO wave 2, 2026-10-02)

Owner-approved positioning: win where Mumablue is weak or where we are different — Catalan written natively, a portrait that resembles the child (built from traits, **never "con foto"**; written when photo upload was off, photo mode is on since 2026-11-08: positioning to be reviewed by the owner), the Reyes funnel. Registry `src/lib/guides.ts` (paths, locales, `published` (Article datePublished), `GUIDES_CONTENT_UPDATED` = sitemap lastmod, footer/hub labels, language-switcher fallback to `/personalized-books`). Copy lives in typed modules `src/lib/guide-copy/{catalan,likeness,compare}.ts` (written natively per locale; facts interpolated from `product-facts.ts` via `guideFacts()`, incl. this season's Reyes cut-off), not in the message files. Shared parts: `src/components/seo-guides/GuideParts.tsx` (hero, price line with "IVA incluido", closing band) + the tools parts (`GuideSections`, `FaqSection`, `RelatedLinks`). Every page: BreadcrumbList + FAQPage JSON-LD, canonical, hreflang only for its own locales (x-default = es), OG image, sitemap, footer "Guías" row, links from the `/personalized-books` and `/gifts` hubs, `/llms.txt`.

- **`/[locale]/personalized-books/in-catalan`** (es + ca; en/fr 404). ca targets "conte personalitzat en català / amb el seu nom / llibre personalitzat per a nens"; es targets "cuento personalizado en catalán" and its CTA opens `/ca/create` (the book is written in the site's language; sticky CTA and name form hidden on the es page so nothing creates a Spanish book). Angles: written in Catalan not translated (personal article check), Sant Jordi / Reis (+ free Carta als Reis), school in Catalan, grandparents' dedication, specs and prices, honest note that the Stripe payment screen has no Catalan. Hero = Noa's real Catalan example (`/ca/examples/{id}`).
- **`/[locale]/personalized-books/looks-like-your-child`** (all 4). The exact traits of the avatar matrix (5 skins, 5 hair colours, up to 7 hairstyles, 6 eye colours, round/square glasses dark/red, freckles, portrait per age band, gender), 6 sample portraits rendered live from the matrix (labelled as samples, not real children), and up to 4 flagged showcase books with cover + portrait + first `PREVIEW_ILLUSTRATION_COUNT` scenes (`getShowcaseLikenessBooks` in `src/lib/showcase.ts`, same filters/public mirror as `/api/showcase/[id]`). "Sin subir ninguna foto" lines render only while `isPhotoUploadEnabled()` is false. Honest line: an illustration that shares their traits, not a copy of their face.
- **`/[locale]/compare`** (es + ca; en/fr 404). Dated table "Datos revisados el 2 oct 2026" Meapica vs Mumablue, Wonderbly, Hurra Héroes: price from, formats, Catalan, languages, shipping, preview, personalisation. Every competitor cell cites a numbered official source (`COMPARE_SOURCES`, list at the bottom with URL + date; raw evidence with quotes in `docs/compare-sources-2026-10-02.json`); unverifiable = "no indicado"; competitor prices "precio mostrado en su web", ours with IVA incluido. Fair sections: where each competitor is better (licences, catalogue, speed, full preview, choose stories, low shipping) and where we fall short (smaller catalogue, partial preview, no express, no Canarias). Micuento left out (micuento.com did not resolve on 2026-10-02, stated on the page). No logos, no disparagement. Re-check all facts and bump `COMPARE_CHECKED_ON` + `GUIDES_CONTENT_UPDATED` before editing any.
- `/ca` home meta description now opens with "Escrit en català" (+ keyword "conte personalitzat en català").

### Catalan cluster (2026-10-09)

Two more guides in the same registry (`src/lib/guides.ts`), **Catalan only** (every other locale 404s; hreflang `ca` + `x-default` = the ca URL; in the sitemap, the footer "Guies" row, the `/ca/gifts` and `/ca/personalized-books` hubs and `/llms.txt`). Each guide can carry its own sitemap date (`updated`) and its own language-switcher fallback (`fallback`). Both emit BreadcrumbList + FAQPage + Product JSON-LD and have an OG image.

- **`/ca/gifts/tio-de-nadal`** ("Regal per fer cagar el tió: un conte amb el seu nom", copy `src/lib/guide-copy/tio.ts`). What the tió traditionally brings and why a book fits, 20 × 20 cm under the blanket, honest note that the story is not about the tió (the dedication can be signed "El tió"), order-by date for 24 Dec from `shipping.ts` + the `DeadlineCards` of `/christmas-delivery`, tió vs Reis, written in Catalan, prices with "IVA inclòs", real Catalan example books, 6 own FAQs (incl. no shipping to Andorra / Catalunya del Nord). Switcher fallback: `/gifts/christmas`.
- **`/ca/personalized-books/in-catalan/by-age`** ("Contes en català per a cada edat", copy `src/lib/guide-copy/catalan-ages.ts`). One section per age band named by school stage (llar d'infants-I4, I5-2n, 3r-6è): how the text changes, the worlds of the band (read from `STORY_TEMPLATES`, each linking to its theme page) and the Catalan example books made for a child of that band; FAQ on lletra de pal vs lligada, which Catalan (standard, as published in Catalunya), reading above age. One page instead of three per-band pages, so it does not compete with `/ca/personalized-books/{band}`, which are already in Catalan.
- **Reis**: no second page. `/ca/gifts/three-kings` got one Catalan-specific section and links to the tió page and in-catalan.
- **Internal links** (`contextGuides` in `guides.ts`, rendered first in the "related" block of `SeoLandingPage`): christmas + three-kings → tió, in-catalan; sant-jordi → in-catalan, by-age; every age landing → by-age (ca). The Reyes tools, in-catalan and every Catalan example page link into the cluster too. `GuideSection` accepts an optional `link` under its paragraphs.
- **Head terms (keyword split, 2026-10-23, from GSC: pos ~85 "cuentos personalizados", ~73 "libros personalizados", ~63 "contes personalitzats")**: one page per plural head term, so they stop competing.
  - Home `/es` = "cuentos personalizados" (+ "para niños"): title "Cuentos personalizados para niños con su nombre | Meapica", hero eyebrow inside the H1 "Cuentos personalizados para niños", meta description leads with the term; server-rendered `WhatIsSection` ("¿Qué es un cuento personalizado?", `seo.home.whatIs`, server-only namespace) before the FAQ, linking the age hub; FAQ item "¿Para qué edades son los cuentos personalizados?" (FAQPage JSON-LD, link to the age hub). `/ca` mirrors it with "contes personalitzats" and its section links `/ca/personalized-books/in-catalan` with the anchor "contes personalitzats en català" (that page keeps the "en català" intent). en/fr: same section and FAQ item, titles unchanged.
  - `/personalized-books` hub = "libros personalizados para niños" / "llibres personalitzats per a nens": title "Libros personalizados para niños de {ageMin} a {ageMax} años | Meapica" (ages from `product-facts`), plural H1, guide "Cómo cambia el libro según su edad" (age bands with real words per page from `getPlanSpec`, Castilian/Catalan edition, formats with "IVA incluido", the free preview).
  - `/gifts` hub = "regalos personalizados para niños": meta description leads with it; the intro links the home with the anchor "cuentos personalizados" / "contes personalitzats" (`<home>` tag in `seo.hubs.*.intro`, rendered by `HubPage`).
- Product JSON-LD also on `/compare` and in-catalan (offers `url` = the page).

## Product facts, structured data and llms.txt (SEO/GEO pass, 2026-10-01)

- **Single source of truth:** `src/lib/product-facts.ts` derives every public fact from the code that runs the product: prices (`STRIPE_CATALOG`, VAT-inclusive), delivery promise (`PROMISED_BUSINESS_DAYS` 7–10 business days, exposed as `DELIVERY_PARAMS` in `shipping.ts`), coverage (peninsula + Baleares; no Canarias/Ceuta/Melilla), ages (2–12 from the template ranges; bands `AGE_BANDS` 2-4 / 5-7 / 8-12 also drive the catalog filter and `/personalized-books`), book specs (20 × 20 cm, 30 pages = Gelato `INNER_PAGE_COUNT`, 12 scenes, 170 g), returns (no withdrawal, defect reprint within 30 days), contact email (`CONTACT_EMAIL` = `SUPPORT_EMAIL`, TODO swap to hola@meapica.es). Messages quote facts through ICU params (`COPY_PARAMS` / `factParams()`: `{minDays}` `{maxDays}` `{ageMin}` `{ageMax}` `{pages}` `{scenes}` `{size}` `{paper}` `{hardcover}` `{softcover}` `{pdf}`), never hardcoded numbers; template age badges render `data.ageRange` from `ageMin`/`ageMax`.
- **Measured vs promised delivery:** customer copy promises 7–10 business days; the Christmas/Reyes cut-offs use the measured Gelato 7–8 calendar days + 6-day buffer (`/christmas-delivery` "Cómo calculamos" states both).
- **JSON-LD** (`src/components/seo/JsonLd.tsx`): Organization (logo, email, contactPoint, Barcelona/ES, `hasMerchantReturnPolicy` = MerchantReturnNotPermitted + legal link; `sameAs` only when `SOCIAL_PROFILES` has real profiles). Product on the home and on every programmatic SEO landing (gifts / ages / themes; same Product, offers `url` = the page carrying it, 2026-10-03): real showcase covers as `image` (fallback template art), offers for hardcover / softcover / PDF with `valueAddedTaxIncluded: true`, `url` = the indexable home (not noindex `/create`), printed offers carry `shippingDetails` (0 €, ES postcode ranges excluding 35/38/51/52, 7–10 business days) and every offer the return policy.
- **SEO landings** (`SeoLandingPage` / `HubPage`): every page has its own FAQ (`seo.{type}.{slug}.faq.q1..a4`) with FAQPage JSON-LD; optional long-form `sections` (three-kings, christmas, `/personalized-books` hub); three-kings and christmas show this season's order-by cards (`DeadlineCards`) and revalidate daily. Keyword split: three-kings = "cuento personalizado de Reyes Magos" (since 2026-11-10; before, "regalo de Reyes personalizado"), christmas = "cuento personalizado de Navidad" (Nochebuena/Papá Noel; ca Tió), `/christmas-delivery` = deadlines. Baptism and first-birthday are framed as keepsakes to read from age 2 (youngest template).
- **Titles:** home "Cuentos personalizados para niños con su nombre | Meapica" (ca "Contes personalitzats per a nens amb el seu nom"; en/fr singular equivalents); the hero H1 contains the head term (eyebrow) + the brand line. `/create`, `/auth/*`, `/checkout/*` have their own noindex titles (`metadata.pages`).
- **Example books** (2026-10-03): `/[locale]/examples/{slug}` (slug from the printed title, e.g. `/es/examples/noa-y-la-llave-de-flor`, `/ca/examples/la-noa-i-la-clau-de-flor`) are indexable, server-rendered (story text in a "Leer el cuento completo" block, always labelled "Ejemplo"), Book + BreadcrumbList JSON-LD, hreflang between the 4 editions of the same book, in the sitemap. Since 2026-10-09 the page also server-renders the book's real art (cover + every ready scene, panoramas 2:1) as `<img>` with a localised alt ("Ilustración en acuarela del cuento personalizado «…», escena 3: …"), visible breadcrumbs, up to three other examples (`ExampleBookCard`, shared with the index), related links (the world's theme page, the child's age page, gifts hub, in-catalan, likeness, all examples) and the site `Footer`. The compact reader header stays instead of the marketing `Navbar` on purpose: the book needs the height and the Navbar's language switcher keeps the path, which 404s here because each locale edition has its own slug. **Sitemap lists only `es` and `ca` URLs** (2026-10-03, `SITEMAP_LOCALES` in `src/app/sitemap.ts`): we ship to Spain only and Google was spending the young domain's crawl on en/fr; those pages still exist, are indexable and keep hreflang. Old `/examples/{uuid}` links 308 to the slug. Blog index: Blog/CollectionPage JSON-LD with its BlogPostings. og:image:alt localized on every share image; `/legal` has its own share image. robots.txt has no `Host:` line.
- **`/llms.txt`** (built in `src/lib/llms.ts`, route `src/app/llms.txt/route.ts`, ISR daily): what Meapica is, prices with IVA incluido, formats, ages, languages, delivery and coverage, this season's cut-offs, returns, who makes it, how the portrait works without a photo, key URLs (incl. `/about` and `/llms-full.txt`), contact; generated from the same constants.

## GEO pass (2026-10-19)

- **`/llms-full.txt`** (`src/lib/llms.ts` › `llmsFull()`, route `src/app/llms-full.txt/route.ts`, ISR daily): the `/llms.txt` brief, then the full text of the facts sheet, the guides (es editions; ca for the Catalan-only tió and by-age pages; the comparison table with its sources) and the published Spanish blog posts, as Markdown with absolute links. Built from the page copy modules and the blog rows, so it cannot drift.
- **"Qué es Meapica" facts sheet `/[locale]/about`** (es + ca; en/fr 404, switcher fallback `/`; copy `src/lib/guide-copy/about.ts`). Plain facts in a `<dl>`: what it is, who makes it (`FOUNDER` = the legal notice: Xavier Huix Trenco, Barcelona), formats and prices with "IVA incluido", the book specs, what is personalised, languages, free preview (cover + portrait + first `PREVIEW_SCENES` scenes, no account), child photos (states the `isPhotoUploadEnabled()` truth: no photo while off; optional, deleted < 24 h when on), delivery, coverage, returns, payment (card, Stripe), contact; then how it is made, how the preview works, privacy, "Quién está detrás" (`#author`, the Person JSON-LD url) and 6 FAQs. JSON-LD: BreadcrumbList, FAQPage, AboutPage, Product. In the sitemap (es/ca), linked first in the footer "Atención" column (es/ca) and from `/llms.txt`. It is a `GUIDES` entry with `listed: false`, so it stays out of the footer "Guías" row and the hub guide lists.
- **Named author:** `FOUNDER` (`product-facts.ts`) is the schema.org Person (`@id` `/#founder`, url `/{es|ca}/about#author`, `worksFor` the Organization) used as `author` in the blog post Article, the blog index BlogPostings and a new Article JSON-LD on the five guides (`GuideArticleJsonLd`, dates from `GUIDES[id].published` + `guideUpdated()`), and as `founder` of the Organization. Blog rows whose `author` is the brand ("Meapica", all 12 today) show "Por Xavier Huix" (`bylineName` in `src/lib/blog.ts`); Article JSON-LD carries `dateModified` (blog: `updated_at`). Guide heroes show a visible "Actualizado el … · Por Xavier Huix" line (`guideByline`) matching the JSON-LD.
- **robots.txt:** a second group names GPTBot, OAI-SearchBot, ChatGPT-User, PerplexityBot, Perplexity-User, ClaudeBot, Claude-SearchBot, Claude-User, Google-Extended, Applebot, Applebot-Extended and Bingbot, allowed with the same disallows as `*` (a named group replaces `*` for that bot). Tokens checked against each vendor's docs on 2026-10-19.
- **Reviews:** `ProductJsonLd` keeps `reviews` unset. There is no reviews table and no real customer review yet (0 paid orders on 2026-10-12): never add Review/AggregateRating markup until genuine reviews exist.

## Paid-ad landings (`/es/l/{slug}`, 2026-10-28, local)

One page per Meta ad so the visitor lands on the scene and line they just watched: ad still (tagged "Escena recreada con IA")
with the ad's quote, H1, "Desde 34,90 € · IVA incluido · Envío gratis" (from pricing), name field + "Crear su cuento"
(→ `/create` + the ad's UTMs, name handed over in memory), the free-preview promise; below: 3 steps, the cover of the book in the video,
estimated delivery, second CTA, price + shipping zones line. Variants (`src/lib/ad-landing.ts`): `soy-yo` (Martín,
«Papá… ¡ese soy yo!»), `la-cueva` (Aitana, gamebook nostalgia), `noa` (bedtime «¿Qué abre una llave de flor?»).
Spanish only, noindex. Design: Claude Design canvas «Meapica · landing de anuncios» (owner-approved). Deviations for honesty:
"Su cara en cada escena" (not "página") and "30 páginas y 12 escenas pintadas" (not "30 páginas pintadas").

## Mobile conversion changes (2026-11-17, design https://claude.ai/artifact/8iw9UuFJSCxqYejQ4rKqEB)

From the funnel of 20 Oct – 16 Nov (phones: 66 previews → 3 checkouts → 0 purchases; nobody returns). Owner-approved:

- ~~Money-back promise "Si no os encanta…"~~ replaced 2026-11-21 by ONE guarantee everywhere: **"Llega a tiempo o te devolvemos
  el dinero"** (`guarantee` box under the pay button, printed formats only; one line under the price in the home hero and the ad
  landings `/l/*`; appended to both returns FAQs; terms section 5 with the conditions; JSON-LD return policy; llms.txt; about
  page; /christmas-delivery method note). Dates = `openGuaranteeCutoffs()` in `src/lib/shipping.ts` (earliest printed cut-off per
  occasion, shown from 1 Nov while open; after the Reyes cut-off every promise disappears and only the free reprint remains).
  Copy in `guarantee.*` + `src/components/seasonal/guarantee.ts`. The Merchant feed text is unchanged on purpose (no
  promotional claims in Shopping descriptions; it already says no returns + free reprint). Refunds are done by hand in Stripe.
- **Ways to pay** as text chips under it (`PAY_METHODS`: Bizum, Apple Pay, Google Pay, card, Klarna). Must match the methods
  switched on in Stripe (all on in the default payment method configuration, checked 2026-11-17).
- **PDF as a visible third row** ("Empieza por el PDF", dashed), with the price of the printed book afterwards (25,00 € /
  40,00 € = `STRIPE_CATALOG.upgrade_*`, the existing `pdf_upgrade` offer: no time limit, not affected by sales).
  `PDF_AS_LINK = false`; the old "¿Solo el PDF?" text link (audit P1-7) is gone.
- **Email as the third field of the waiting screen**: the `SendPreviewEmail` box moved from under the progress card to right
  after "De parte de", titled "¿A qué correo te guardamos el cuento?". Same consent mechanics (the button is the consent).
- **WhatsApp** (`ShareWhatsApp`, under the book on the preview): "¿Lo decidís entre dos?" with "Enseñárselo a mi pareja" /
  "Pedírselo a los abuelos", real `wa.me` links with a ready message + the read-only share link. Event `preview_share_whatsapp` {target}.

## "¿Qué te frena?" on the book preview (2026-11-17)

Why: the funnel of 20 Oct – 16 Nov showed 154 of 162 people leave on the preview / order screen and no tool says why.
`PreviewFeedback` (`src/components/create/PreviewFeedback.tsx`) asks one optional question, "¿Qué te frena para pedirlo?",
on a purchasable preview without a pay click, `PREVIEW_FEEDBACK_DELAY_S` (8) visible seconds after the parent reaches the
last spread of the book, or after the pointer leaves the window through the top on desktop (exit intent). Since
2026-12-17 (owner decision): never while they are still reading; the old 45 s timer covered the book on phones. One tap on a
chip: `price` · `likeness` ("No se parece a {name}") · `story` · `later` · `browsing`; then "¡Gracias!" and it closes
(`likeness` opens the look sheet at once instead). Once per
story and device (localStorage `meapica_feedback_<storyId>`), paused while the reveal, an edit sheet, the consent sheet or a
checkout is on screen, cancelled by any pay click, dismissible. Phones: a card above the sticky buy bar (never over a buy
button); desktop: bottom-left. Stored by `POST /api/stories/{id}/feedback` (owner only) in `preview_feedback` (one row per
story, last answer wins; RLS on, service role only; no personal data beyond the owner id). Read-out:
`select reason, count(*) from preview_feedback group by 1 order by 2 desc`. Copy: `crear.preview.feedback` (4 locales).

## Painting screen ready state + auto-open (`/create/{id}/generate`, 2026-10-28, local)

Why: in prod 3 Meta ad visitors reached the painting screen, 2 got `preview_ready`, none opened `/preview`: on phones
the big "Ver el libro de {name}" button was desktop-only and the dedication editor filled the screen.
- **Ready button on every size:** when the preview is done the primary "Ver el libro de {name}" sits right under the
  ready title, above the dedication (visible without scrolling at 390×844); the footer "Ver su libro" stays.
- **Auto-open:** only when the preview finishes during this visit (POST answer or poll), never on a revisit of an
  already-painted book (first status check already done). A notice under the button shows "Abriendo su cuento…" with a
  3-second countdown (number + thin draining bar, static with `prefers-reduced-motion`) and "Quedarme aquí" (cancels for
  this visit). Then `openBook()` runs as the buttons do (dedication flushed, one-shot reveal on the preview).
- **Never while writing:** no countdown if focus is inside the dedication/sender fields or they were edited in the last
  4 s; focusing or editing them during the countdown cancels it. Ready while the tab is hidden: the countdown starts when
  the parent comes back (hiding the tab mid-countdown pauses it the same way). If the notice is off-screen it is scrolled
  into view.
- Code: `src/app/[locale]/create/[storyId]/generate/page.tsx` (`AUTO_OPEN_SECONDS`, `TYPING_GRACE_MS`), strings
  `crear.generar.autoOpening` / `autoOpenStay` (4 locales), `.auto-open-drain` in `globals.css`. E2E: `e2e/creation-v2.spec.ts`
  › "auto-open when the preview is ready" (390×844, Instagram iPhone UA, all APIs mocked).

## Home landing (`/[locale]`, brand refresh 2026-09-30)

Built on `docs/brand.md` + `src/components/ui/*`; components in `src/components/landing/`. Section order
(conversion order: promise → how → what the gift really is (emotion) → pick a story → proof it is theirs → the physical book → objections → close with their name).
Copy strategy (2026-09-30 emotion pass): every section is clear first, then carries one true emotional moment of the gift (the first look at their name, the bedtime "otra vez", the dedication they will reread as adults, a keepsake that outlives toys). Headline ES: "El cuento que te pedirá otra vez"; the sub says in one line what it is (name on the cover, watercolor face, adventure you choose, printed and home). Copy that follows the typed name: hero cover caption, `Moments` title/texts/dedication, `FinalCta` title ("El libro de Lucía empieza aquí.").

| # | Section (component, anchor) | Background | What it does |
|---|---|---|---|
| 1 | `Hero` | paper | H1 + "¿Cómo se llama?" field; the `LiveCover` (LCP image, `priority`, `alt` = `hero.coverAlt`) shows Noa's real painted cover (`LANDING_EXAMPLE.coverSrc`, printed-front layout `titleAt="top"`: "La aventura de Noa", caption "Ejemplo: el cuento de Noa, 4 años") and the title updates with the typed name on every keystroke (art stays Noa's); phone cover sized so CTA + price line fit the first screen of an iPhone 14 (390 × 664 visible); CTA "Crear el libro de {name}" → `/create?name=…` (works without JS: GET form). Price "Desde 34,90 € · IVA incluido · Envío gratis" + client-side delivery window. |
| 2 | `HowItWorks` (`#manifesto`) | surface | The five real creation steps illustrated with one example child (Noa, 4, forest world — a real showcase book in all 4 locales, `HowItWorksExample.ts`; its `gender` drives the Catalan personal article "de la Noa" / "d'en …" via an ICU select in the landing strings); step 1 is an illustration, not an input. Desktop-only CTA. |
| 2b | `Moments` (`#moments`) | brand-deep (full-bleed, the page's one warm dark band) | "Lo que de verdad le regalas (a {name})": three moments on paper cards, each with real art: the cover with the typed name (`LiveCover`; before a name, the example child's real painted cover) + a quiet "Escribe su nombre y míralo aquí" button that focuses the hero field; bedtime ("«Otra vez»"), watercolor `public/images/landing/bedtime.webp` (generated 2026-09-30, fal `flux-2/edit` with book art as style reference, no real person); the title + dedication page (p1 layout) with an example dedication labelled "Dedicatoria de ejemplo". Scroll-in reveal (`Moments.module.css`, cover tilt-and-rise), off with `prefers-reduced-motion`; content visible without JS. No CTA (sticky bar covers phones). |
| 3 | `BookCollection` (`#catalog`) | paper | 10 worlds, real showcase covers first (today space, pirates, forest, dinosaurs and castle — see curation note below); age filter chips (radiogroup, arrow keys); carousel < xl, 5-col grid ≥ xl. Each card is one link → `/create?template={id}&from=catalog` (world preselected); "Ver por dentro" → `/examples/{id}` when a real book exists. |
| 4 | `UniqueEdition` (`#unique-edition`) | surface | "No es una plantilla con su cara pegada": 4 real pages of Noa's book + 4 points; link to Noa's book. |
| 5 | `QualitySection` (`#artisanal`) | paper | Open `BookMockup` + specs table (20 × 20 cm, 170 g, covers, shipping, PDF) + both prices with VAT. |
| 6 | `AdventurePack` | — | Only when `ADDON_ENABLED.adventure_pack` (off). |
| 7 | `FaqSection` (`#faq`) | surface | 7 questions in native `<details>`; answers built from `pricing.ts` / `shipping.ts` (season cut-offs); single `FAQPage` JSON-LD from the same list. |
| 8 | `FinalCta` (`#final-cta`) | paper | Closing line + the same name field as the hero (shared `HeroNameStore`) + live cover → `/create` (name handed over in memory, never in the URL). |
| — | `Footer`, `MobileStickyCta` | brand-deep / — | Sticky "Crear su libro" bar on phones/tablets (< lg): appears after the hero CTA scrolls out, hides over `#final-cta` and the footer; on pages without the hero it appears after 60 % of the first screen. |

Navbar links: Cómo funciona (`/#manifesto`), Cuentos (`/#catalog`), Ver un ejemplo (`/examples`), Preguntas (`/#faq`).
`/create` takes the name a CTA handed over in memory (`HeroNameStore`), or `?name=` on a hard load (no-JS form, email links; trackers wait until it is stripped), step 1 prefilled (same name as the saved draft → resume it), and `?template=`.

**Showcase curation (which real books the public sees).** The single source of truth is the DB flag `stories.is_showcase` (+ status `ready`/`ordered`, `SHOWCASE_STATUSES` in `src/lib/showcase.ts`). It drives every public surface at once: the landing `BookCollection` cards and "Ver por dentro" (`/api/showcase`), the `/examples` index and `/examples/{id}` viewer (`/api/showcase/[storyId]`), and the SEO pages built on `SeoLandingPage` (themes / personalized-books / gifts). A world without a flagged book falls back to its template art with no "Ver por dentro"; an unflagged `/examples/{id}` shows "Cuento no encontrado". Rule (owner, 2026-09-30): **only flag a book after a page-by-page art + text review in every locale** — consistent protagonist and companions, no anatomy/duplicate-character/logic errors (e.g. a landmark visible from inside itself), text matching the pictures, no typos, print resolution (≥ 2400 px; the 1024 px March-2026 books do not qualify), no watermark/signature marks, no third-party IP lookalikes. When in doubt, leave it unflagged. **Rule (owner, 2026-09-30, showcase v2): examples must be generated by the current production pipeline — the same code path, models and premium final render a paying customer gets (Book Plan → preview session → `advanceFinalImages` with its QA judge + repairs, "Créalo tú" avatar-matrix face anchor) — and pass a page-by-page human QA of art and text in every locale before they are flagged.** Fixes use the customer paths only: per-image repair/re-render through `advanceFinalImages`/`repairShot` (same prompts and sheets) and text edits of `generated_text`. Translations follow the Hugo model: one row per locale sharing the ES art rows, `story_decisions.showcaseTranslationOf` = ES id, translated scenes/title/synopsis/final message/dedication/signature/map-game labels. Current flagged set (showcase v2, 2026-09-30, 20 rows, owner user `showcase+examples@meapica.com`): **space** — Martí, 7 (medium-light skin, short brown hair, round dark glasses, red jacket): es `31ada3cf-f98d-40f3-b978-d5f84ee99ef1`, ca `63c2b7fc-5c4d-494c-b4a1-95087786c470`, en `f9b0ae87-c2e4-4b20-8870-4f6b7eb8c9d5`, fr `ac800cb9-debb-4558-ab31-8132d7a00040`; **pirates** — Aitana, 6 (medium skin, dark-brown braids, teal jacket): es `5f4ace1a-0f90-4e2c-bf72-9f2a15ff84a6`, ca `a9e6218a-3633-4681-92ec-900e2b43c6cb`, en `aa034b64-77da-432f-9fff-b5cb246bce7a`, fr `779057b7-595b-4a0b-9855-d354c26e6652`; **forest** — Noa, 4 (light skin, red curls, freckles, green eyes, yellow jacket; the landing example): es `bc6e2dbd-fd14-4c5d-a9d0-07b10cffdbf2`, ca `5dfc4f5e-9a42-4ae5-a42b-a821d36c2f01`, en `602106d0-7b6d-4f6b-a862-bedb0eb6debc`, fr `7294b4d0-ecd1-4dcb-a744-faead62d58ba`; **dinosaurs** — Leo, 5 (dark skin, black afro, orange jacket): es `159f5965-7601-478d-8590-cda0d8253d62`, ca `fd5512f6-527e-4f2b-b344-749b8e0d3cfe`, en `62a6cde5-6c4c-47bd-bef2-9ea94ffb82a4`, fr `3d582903-f954-4a3e-b6ff-84f4c98051b3`; **castle** — Lucía, 9 (very dark skin, long black hair, plum jacket): es `461c6578-404b-4362-8dff-afcae81f6141`, ca `cbe54fa8-bbd2-4511-b08a-64e6fc079d4a`, en `b8e7eed9-b151-469b-bfdb-9298d12a2650`, fr `86146e9f-ad8c-42a5-acaf-2fac742c3ef9`. Retired (unflagged 2026-09-30, data untouched): Hugo/forest ×4 (`1a924f3c…`, `2152a65e…`, `2b1d4dfb…`, `305c2236…`; older pipeline, replaced by Noa). Still unflagged: Carla/pirates ×4 (a second lit lighthouse outside the lighthouse window, scenes 7 & 11), Pau/space ×4 (text "one sock on / sneaker left under the bed" vs sneakers in every picture; fr scene 10 "son souffle, trop petite"), and all March-2026 books — Lao/superhero ×4, Mani/castle ×4, Sam/candy ×4, Teo, Luna, Mia ×2 (1024 px art, protagonist drift, duplicated child, signature marks, Star Wars-like droid). The example PDF (`/api/showcase/[id]/pdf`) prints the same pages as the customer's: p. 27 hero portrait (`imageAssets.finalHero`) and pp. 28–29 adventure map + game, mirrored by `scripts/publish-showcase.mts`. After re-flagging, run `scripts/publish-showcase.mts` so the images reach the public bucket.

### Cookie consent + ad measurement (2026-09-30)

When ads tracking is on (`NEXT_PUBLIC_META_PIXEL_ID` and/or `NEXT_PUBLIC_TIKTOK_PIXEL_ID` set), first-time visitors see a small cookie notice (bottom; a full-width bar below 1024 px, a bottom-left card from 1024 px that sits just above the creation footer so it never covers "Atrás") with **Rechazar / Aceptar** at equal weight and a link to `/legal#cookies`. As a bar the notice is one compact row (2026-10-27): a short line ("Cookies propias y de terceros para análisis y anuncios.") with "Más información" and "Configurar", and Rechazar / Aceptar beside it (third parties are named in the settings layer and in the cookie policy); on a 390 × 844 phone it stays below the hero CTA and its price line and it never covers a bottom bar: it publishes its height as `--cookie-banner-h` and the creation "next" bar, the preview buy bar and the landing sticky CTA sit on top of it (`body` keeps the same room at the end of the page). Rejecting keeps the site fully usable. "Configurar cookies" in the footer reopens it; withdrawing deletes the ad cookies. Only with consent: Meta and TikTok pixel events (view, story chosen, preview emailed, checkout started, purchase), the purchase sent server-side to Meta and TikTok, and the visit's UTMs attached to the order in Stripe. Legal texts (cookies + privacy, 4 locales) list Meta Platforms Ireland, TikTok Technology Limited and the consent basis.

## Order step (screen 6) conversion pass (2026-11-09)

Why: in the 21 days to 9 Nov, ~51 parents reached the formats and prices, 3-4 pressed pay, 1 paid. Benchmarked against
Wonderbly, Librio and Hurra Héroes (none shows a Reyes date in the flow; all charge shipping at the cart).

- **"Llega a tiempo" card** right above the formats (printed formats, 1 Nov – 5 Jan): "A tiempo para Nochebuena y Reyes" /
  "A tiempo para Reyes", today's delivery window ("Llega entre el X y el Y (fecha estimada)") and the selected format's most
  conservative cut-off ("Para Nochebuena, pídelo hasta el 10 de diciembre", "…pídelo hoy" on the last day), linking to
  `/christmas-delivery`. After the last printed cut-off: "Impreso ya no llega para Reyes" + a one-tap "El PDF sí: te llega por email
  (9,90 € IVA incluido)". Single source: `arrivalPromise(today, format)` in `src/lib/shipping.ts`. Outside the season only the
  delivery line shows.
- **"Por dentro"** (mobile only): the 3 illustrated preview scenes as thumbnails + "+9 escenas más"; a tap opens that page in the
  viewer above. Nothing new is generated. The mockup is smaller on mobile so the formats come sooner.
- **Withdrawal consent without a blocking box:** the unticked box stays right above the pay button (same text and version, art. 103 c
  + m LGDCU: every printed format also delivers the PDF at once, digital content needs prior express consent). Pressing pay
  without it no longer scrolls to a red error: a sheet "Antes de pagar" shows the same statement with **"Acepto y voy al pago"**
  (the express act) and "Volver". The server still refuses checkout without `withdrawalConsent: true`.
- **Guarantees, honest only** (no reviews exist yet, none invented): Stripe secure payment + the methods actually enabled on the live
  account ("Tarjeta, Bizum, Apple Pay o Google Pay"), free shipping to península + Baleares, free reprint if it arrives damaged or
  with a print defect, made in Barcelona / printed in Europe.
- **"Así queda en casa"** (printed formats only, 2026-11-16, `BookAtHomePhotos`): 3 photos of the sample book "Noa y la llave de flor"
  (hardcover) on a table, open on a sofa and as a gift, under the guarantees. They are AI-recreated (gpt-image-2.5-sunburst from the
  real cover mock-up and real inside pages, not a real delivery), so the caption saying so is always visible (`crear.purchase.atHome`).
  Swap for real photos when printed samples exist. Files: `public/images/purchase/`.
  The table and gift scenes are blank-cover "plates" (`home-*-blank.webp`, same book with a white cover and a plain spine):
  the buyer's OWN cover (`CoverFace`) is laid on with a CSS `matrix3d` homography (`src/lib/perspective.ts`, self-check
  `scripts/check-perspective.mts`; quads found by thresholding the white cover, +3 px) and the plate is multiplied back over it
  (clip-path to the cover) for real light, hinge groove and board edges. No spine overlay: the plate's real spine shows, without text.
  The open-book scene keeps sample pages (curved gutter); the caption says so. New plate = new filename (Next image cache).
- **"¿Lo pides más tarde?"** (send me the preview + remind me) moved below the buy panel on mobile (it sat between the book and the
  price since d9bccf6); on desktop it stays under the book in the left column.
- Prices unchanged; "IVA incluido" next to every price as before.

### Order step, 2026-11-11 (audit: 20 saw the formats in 2 days, 3 pressed pay; nobody was stopped by the consent)
- **Softcover preselected** (`DEFAULT_BOOK_FORMAT`): the CTA now says 34,90 €, the same "desde" price as the sticky bar; hardcover
  stays first as the upgrade ("Solo 15,00 € más que la blanda").
- **Ways out after the doubts**: FAQ → "¿Lo decides más tarde?" → (phones) the email box, all below the price.
- **Email while painting**: the email box is offered on the painting screen ("¿Te lo guardamos?"). Same consent text and version
  (2026-11-05): "Envíamelo y recuérdamelo" stores `preview_reminders` at once (reminders still arrive if the tab is closed; the
  first one 1 h later carries the link), the link itself is sent when the preview is ready. "Enviar solo el enlace" stores nothing
  and is sent from the page when ready.
- Not changed on purpose: Stripe keeps phone (carrier on a failed delivery; Checkout can only require it or drop it) and the
  optional NIF field (a collapsed "comprar como empresa" box, no friction for consumers).

## "Continue your book" link (2026-11-21)

Guest books live in one browser (anonymous session). Parents create the book in Instagram's or TikTok's in-app browser and open
the email in Gmail or Safari, where the old read-only share link had no buy button (11 reminder opt-ins, 0 orders). Now every email
to the OWNER (send-preview + the 3 reminders) carries a personal link `/<locale>/continue/<token>`:
- Opened in any browser: a guest session is created the usual way if there is none (BotID), the story moves to that browser (or to
  the signed-in account) with its unpaid draft order, and the parent lands on `/create/<id>/preview` with the buy panel.
- Moves only a story that is still a **preview** owned by a **guest**. A registered account's story or a book with a paid order is never
  moved: the preview page offers the login (which claims paid orders by email). Bad, tampered, expired or deleted link → "Este enlace
  ya no funciona" with "Crear un cuento nuevo" + login, no hint of which part failed.
- Valid 30 days from the send (each reminder sends a fresh link). Every send and every claim counts as activity for the guest purge,
  so a story is never deleted while one of its links works.
- The email says the link is personal (do not forward it) and points to "Compartir" for family. The read-only share link
  (`/preview/<token>`, "Compartir", WhatsApp buttons) is unchanged. Nothing new is stored (privacy policy unchanged).

## Abandoned-preview reminders (2026-10-03)

Where the parent previews the book (`/create/<id>/preview`), the "¿Lo decides más tarde?" › "Recíbelo por email" option sends
the owner's "continue your book" link (transactional, nothing stored) and offers an **unticked** box "Recuérdamelo por email: como mucho 3 avisos sobre
este cuento en 3 días…" with a link to the privacy policy. The account email is prefilled for signed-in parents.

- **Legal basis:** express consent (LSSI art. 21.1 + RGPD art. 6.1.a). Before this, an address given at preview was not stored and
  the passwordless-login address was collected for the account only, so neither allowed commercial follow-ups (art. 21.2 needs a
  prior purchase). Proof of consent in `preview_reminders` (date, locale, text version `PREVIEW_REMINDER_CONSENT_VERSION`, source).
  Privacy policy §4 + §5 updated (4 locales, "Última actualización" 2026-10-03).
- **Sequence:** 1 h, 24 h, 72 h after the consent (reminder 1 "sigue aquí", 2 "¿cómo acaba?" with prices IVA incluido, 3 "último
  aviso"), each with the cover, the "continue your book" link (2026-11-21, above) and the nearest printed-book cut-off from `src/lib/shipping.ts` (only within 75 days
  of it; after the last cut-off and before Reyes: "el PDF sí llega"). Never 22:00-08:00 Spain time; an overtaken reminder is skipped
  (one email per run); nothing after consent + 120 h.
- **Stops:** paid order / story past preview (`purchased`), address in `email_suppressions` (`unsubscribed`: one-click
  List-Unsubscribe + link in every email + the preview email itself), story gone or back to draft (`story_unavailable`), too late
  (`expired`). Max 3 emails per story ever (re-submitting never restarts a sequence). Unsubscribing suppresses the address for all
  commercial email (also the PDF → papel reminder).
- Languages: es / ca / en / fr (story locale of the request). Kicker "Recordatorio" + seller identity in the footer (LSSI 20.1).
- **Unfinished checkout (2026-11-09):** if a Checkout Session of the story expires unpaid (sessions last 1 h), the next reminder
  goes out right away (next cron run, still outside 22:00-08:00) worded "Tu pedido del libro de X se quedó a medias… No te hemos
  cobrado nada", CTA "Terminar mi pedido". It is one of the three, never a fourth, waits while another checkout of the story is
  open, and only reaches parents who ticked the box. Stripe's own recovery emails and promotional-consent checkbox are US-only,
  and nobody without that consent gets an abandoned-checkout email.

## Pack Reyes + Black Friday (2026-10-26)

- **Offer:** every printed book paid from 26 Oct to the printed Reyes cut-off by formula (22 Dec, `earliestPrintedCutoff(…, { formula: true })`, not shortened by the 2026 override of the Reyes promise) earns ONE
  single-use code: a second book in softcover at **19,90 € IVA incluido** (Stripe coupon `meapica_second_book_softcover`,
  15 € off the softcover product only, so add-ons stay full price; hardcover is refused). Valid until 6 Jan 23:59 Madrid. Any
  story or child; the code can be given to another family. 0 € orders, the PDF and an order paid with a pack code earn none.
  Rules: `src/lib/second-book.ts` (+ `second-book.check.mjs`); Stripe side `src/lib/growth/second-book.ts`; table
  `second_book_codes` (service role only).
- **Issued** in `recordPaidSession` (best-effort, before the confirmation email). **Shown** in the confirmation / book-ready /
  delivered emails (commercial block, only with the unsubscribe link), the success page and each order in "Mi cuenta".
- **Applied by itself** at checkout when the holder (same account or email) picks softcover and is not typing their own code
  nor holding a voucher/creator credit; it beats a /r link code.
- **Shown on the order screen (2026-12-01, after a buyer could not see their code):** when the signed-in buyer holds a
  usable code, the softcover row shows ~~34,90 €~~ **19,90 €** IVA incluido + "Tu código X del 2.º libro se aplica
  automáticamente al pagar", and the CTA, sticky bar and consent sheet use 19,90 € (+ add-ons at full price). Same rule as
  the checkout: `checkoutPromotions` (`src/lib/checkout/promotions.ts`) serves both `/api/checkout` and
  `GET /api/checkout/promotion` (`{ packReyes: code | null }`, private no-store, fails soft to null). "¿Tienes otro
  código?" drops it to the list price, with a "Usar mi código X" button back; the "2.º libro a 19,90 €" earning line is
  hidden on that softcover choice (a book paid with a pack code earns none). Outside the Christmas window (23 Dec – 6 Jan)
  it still shows, with the other-code button. If Stripe refuses the code the checkout falls back (−20 % / list price) and
  the operator gets a `checkout-second-book-refused` alert. The "Comprar otra copia" sheet (Mi cuenta, no post-purchase
  offer) shows the same 19,90 € + code line on softcover. Dev fixture: `/es/dev/purchase?packReyes=MEARTEST`; e2e:
  `e2e/paywall.spec.ts` "Pack Reyes code".
- **Before purchase:** a paywall line ("Con este libro, el 2.º en tapa blanda te sale a 19,90 € IVA incluido") and the season
  banner (from 1 Nov). Since 2026-11-13 Black Friday is its own offer (below); the pack runs alongside it unchanged and the
  two never stack on one order (on softcover the pack code wins, 15 € > 6,98 €).
- Known gap: refunding the earning order does not revoke its code.

## Christmas offer 2026: the Black Friday −20 % continues until 22-12 (owner 2026-11-30)
- **Ended early on 2026-12-17 (owner):** `BLACK_FRIDAY.to` = 16-12. After 30 days at −20 % the lowest price of the
  previous 30 days is the sale price, so a reduction against 34,90 / 49,90 € can no longer be announced (Omnibus
  art. 6a, CJEU C-330/23 Aldi Süd; a constant −20 % is not a progressive reduction). List prices from 17-12.
  The Stripe coupon and `NAVIDAD` code keep redeem_by 22-12 (a code typed by hand at Stripe is not an advertised reduction).

- Same rules, same code path (`src/lib/black-friday.ts`): window extended to 2026-11-13 → 2026-12-22 (last printed order
  for Reyes), one continuous campaign so the Omnibus reference stays the list price. Gift vouchers keep the 20 %.
- Renamed in the UI from 30-11: banner "Regalo de Navidad: −20 % en tu primer cuento hasta el 22 de diciembre" (gift icon,
  pine), labels "Navidad −20 %". Struck prices stay on the teasers: the Merchant feed sends `sale_price`, and Google checks
  that the landing page shows it.
- Stripe (live + test, created 2026-11-30): coupons `meapica_christmas_2026` (book formats) and
  `meapica_christmas_2026_vouchers`, promotion code `NAVIDAD`, redeem_by 22-12 23:59 Madrid. The Black Friday objects
  expire by themselves on 30-11 23:59. The offer reverts by itself on 23-12 00:00 Madrid.

## Black Friday 2026: −20 % on the first book (owner 2026-11-13)

- **Offer:** 20 % off the book format line of a first book from deploy (13 Nov) to **30 Nov 23:59 Madrid**: PDF 9,90 → 7,92 €,
  softcover 34,90 → 27,92 €, hardcover 49,90 → 39,92 € (IVA incluido). Not on extra copies (19,90 / 29,90 € stay), PDF →
  print upgrades, post-purchase offers, reorders or the 19,90 € Pack Reyes. One code per order.
- **Gift vouchers too (owner 2026-11-21):** same −20 % and window on `/gift-voucher` (PDF 7,92 · softcover 27,92 · hardcover
  39,92 €, IVA incluido): struck list price + sale price per format, "Black Friday −20 % hasta el 30 de noviembre · Precio más
  bajo de los últimos 30 días", pay button at the sale price; Stripe applies coupon `meapica_black_friday_2026_vouchers`. The card
  still redeems for its whole format (100 % coupon on that format), so a card bought at −20 % pays the full book; it cannot be
  stacked with the 20 % on the book (one discount per Stripe session). Reverts on 1 Dec by itself.
  Rules + window: `src/lib/black-friday.ts` (+ `black-friday.check.mjs`); Stripe objects in docs/stack.md.
- **Shown:** order screen (struck list price + sale price per format, "IVA incluido", Omnibus line «Precio más bajo de los
  últimos 30 días: 34,90 €», a "Black Friday −20 % · hasta el 30/11" label, the end date and "no acumulable" under the pay
  button, the button total at the sale price); "desde" teasers with the struck list price (home hero, home sticky bar,
  story cards, quality block, preview sticky bar and book teaser, `/es/l/*`, theme / gift / hub pages); FAQ prices and
  "Libro impreso desde" quote the price paid that day; the season banner leads with "Black Friday: −20 % en su cuento hasta el
  30 de noviembre" (cut-off as the secondary line, links to /create; a dismissed banner shows once more). Home Product
  JSON-LD: sale `price` + `StrikethroughPrice` list price, `validFrom` / `priceValidUntil`. Feeds and `llms.txt`: see stack.
- **Codes:** applied automatically. "¿Tienes una tarjeta regalo u otro código?" (every buyer, during the window) drops it so
  Stripe shows its code field (gift voucher recipients, AMPA codes); "Volver al −20 %" undoes it. A friend's referral code
  (10 €) beats it on printed books and the panel says so; a creator's code (10 %) loses to it but the creator still earns the
  commission (`metadata.creator_code`). A creator code typed by hand in Stripe replaces the 20 % only if the buyer chose
  "otro código" first (the note says it does not combine).
- **Reverts by itself** on 1 Dec 00:00 Madrid (no deploy). An order paid at the Black Friday price still earns the Pack Reyes code.

## Advent calendar (`/advent`, es + ca only, live since 2026-10-27, commit 982f9e9)

Free, web-only calendar for 1–24 December 2026: one door a day, each a short bedtime mini-story (≈120–190 words) starring
the child by name, plus a closing bedtime question. Story arc: Bartolo, the Three Kings' youngest camel, is sent ahead to
learn everything a caravan camel must know (staying still, tiptoeing, the runaway star map, the caravan whistle…); on
Nochebuena (door 24) he goes back to Oriente with the child's letter, leading toward the Reyes book.
- **Routes:** `/[locale]/advent` (indexable, sitemap, hreflang es + ca + x-default es, OG image; ISR 10 min) and
  `/[locale]/advent/unsubscribe?t=` + `/[locale]/advent/confirm?t=` (noindex). `/en|fr/advent` are 404; the language switcher sends them to `/`.
- **Doors** (`src/lib/advent/calendar.ts`): unlocked by Spain date; past doors stay open, future ones locked (their text
  never reaches the browser); before 1 Dec the page is a teaser + sign-up; after the 24th all 24 stay open. Dev preview:
  `?now=YYYY-MM-DD` (page, PDF route, cron). `?door=N` opens a door directly (email links).
- **Stories** (`src/lib/advent/stories.ts`): written natively in Spanish and Catalan, static, no AI at runtime. Tokens for
  the name (Catalan personal article "la Noa / en Pau / l'Anna", `d'en`, `a la`…, from `catalanArticle`) and gender
  alternatives `[boy|girl|neutral]` (neutral = a gender-free phrase); Catalan with an unknown article falls back to the
  bare name. Art: existing path illustrations only (21 reyes, 2 forest, 1 castle), no lettering.
- **Who the stories are for:** a signed-in visitor (guest sessions included) with a saved character → its name and the
  watercolour portrait rebuilt from its traits (never `avatar_url`). Otherwise "¿Para quién son los cuentos?":
  "Crear su personaje" (sheet with name, age 2–12 and the compact "Créalo tú" picker, saved by `POST /api/characters`
  under the account or a silent guest session, so `/create?characterId=` prefills it) or "Solo su nombre" (kept in
  localStorage, no portrait) with an optional "Los cuentos hablan de… una niña / un niño / prefiero no decirlo"
  (owner-spec gap filled 2026-10-27: Catalan articles and agreement need it; default = neutral wording).
- **Door view:** art + portrait, story, "Descargar en PDF" (`GET /api/advent/pdf`, in memory, nothing stored), share
  (public calendar URL only, never the name), "Mañana se abre la puerta N", the Reyes-world teaser while it is on sale,
  and the full-book CTA. From the 24th: "Descargar el libro en PDF" = "Su libro de Adviento" (cover + 24 doors).
- **Daily email** (`src/lib/advent/send-run.ts`, `email.ts`): explicit unticked consent ("un email al día del 1 al 24 de
  diciembre con el cuento en PDF"), stored in `advent_subscriptions` with version/date/source. **Double opt-in** (owner
  2026-10-27): a sign-up whose email is the signed-in account's own verified address is active at once; every other one
  is pending (`confirmed_at` null) and gets ONE plain, non-commercial confirmation email (es/ca, no offer, no PDF,
  "Confirmar" → `/[locale]/advent/confirm?t=`, a noindex page whose button POSTs `/api/advent/confirm`, so mail scanners
  cannot confirm); a pending re-sign-up re-sends at most every 10 min; a guest re-sign-up of a confirmed address changes
  nothing; `confirmed_at` is the consent proof. Unconfirmed rows never get anything else. The page then says "Te hemos
  enviado un correo para confirmar". Each morning (cron, 1–24 Dec
  Spain time) one email with that door's PDF (on the 24th also the compilation); no backfill for late sign-ups;
  idempotent per subscriber and day (`last_sent_day`). Portrait PDFs only when the subscription is linked to an account
  whose confirmed, non-anonymous email is this address (re-checked at send time); everyone else gets name-only PDFs.
  The email carries the book offer, so it is labelled "Oferta", names the seller, has an unsubscribe link (advent-only
  stop by token) + RFC 8058 one-click, and skips addresses in `email_suppressions`. Privacy policy §4 lists it
  (consent basis), updated 2026-10-27 in 4 locales.
- **Book CTA everywhere** (page band, door view, email): "Crear el libro de {name}" → `/create` (name handed over in memory; email links keep `?name=`, trackers wait until it is stripped) (+ `characterId`),
  prices from `adventOffer()` with "IVA incluido": "desde 34,90 €", the Pack Reyes 19,90 € line while codes are issued,
  "Para Reyes, pide hasta el 22 de diciembre" while the printed cut-off is open, then the instant PDF price.
- **Entry point:** a nav link "Adviento" (es/ca, 15 Nov – 24 Dec); the seasonal banner is untouched.
- **Analytics** (consent-gated `trackEvent`): `door_open` (door number, never the name), `advent_signup` + `Lead`
  (`content_name: advent`), `advent_cta_click` (placement). `/advent` is a PostHog private path (replay masked).
- Checks: `node --experimental-strip-types src/lib/advent/advent.check.mjs` (dates, double opt-in rules, all stories) and
  `npx tsx --tsconfig tsconfig.json src/lib/advent/send-run.check.mts` (cron + sign-up/confirm against an in-memory DB).

## Referral programme "10 € y 10 €" + gift vouchers (2026-10-09)

Rules in `src/lib/promo-codes.ts` (pure, checked by `src/lib/promo-codes.check.mjs`); server code in `src/lib/growth/`.

- **Referral:** every paid book order (PDF or printed) gets one personal code (`MEA` + 6 chars), a Stripe promotion
  code on coupon `meapica_referral_10` (10 € off, applies only to the softcover/hardcover book products, so never the
  PDF, extra copies or upgrades; max 20 uses per code). Shown: QR + code + one line on the **last inner page**
  (colophon, replaces the plain meapica.es QR; book locale), a commercial block in the order confirmation,
  `book_ready` and `delivered` emails (only with marketing permission + unsubscribe link, LSSI 21.2), and the
  library order card ("Copiar enlace"). Link `/<locale>/r/<code>` sets cookie `meapica_ref` (30 days; readable by the page since 2026-10-23, see Creator programme) and
  redirects to `/create`; `/api/checkout` pre-applies it to a printed book (Stripe `discounts`, the code field is then
  hidden) unless it is the buyer's own code; an unusable code falls back to a normal checkout.
- **Reward:** when an order paid with a referral code is paid (webhook), the referrer gets a single-use 10 € code
  (`MEA` + 10, same coupon, 12 months) by email, once per referred order. No reward for own orders (same email,
  account or Stripe customer) nor when the buyer already had a live order (returning customer).
  Known gap: a refund after the reward does not revoke it (deactivate by hand in Stripe).
- **Gift voucher** (`/gift-voucher`, linked from the footer and the Christmas delivery page): buy a voucher for one
  format (hardcover 49,90 €, softcover 34,90 €, PDF 9,90 €, IVA incluido) with optional recipient name (40) and
  message (240). Stripe Checkout sells catalog items `voucher_*` (same amount and tax code as the book: single-purpose
  voucher, VAT at sale). On payment (webhook or thanks page, idempotent): `gift_vouchers` row, single-use code
  (`MEA` + 10) on the 100 % coupon of that format, no expiry (owner decision 2026-10-10), email to the buyer with a printable card
  (`/<locale>/gift-voucher/card/<signed token>`) and the invoice link. Redeeming = typing the code at the book
  checkout → 0 € order → normal fulfilment (Checkout still collects the shipping address). A full refund
  (withdrawal within 14 days) deactivates the code and issues the credit note. Terms: legal page, terms §7 and §8.
- **Fail soft:** until `scripts/stripe-setup-catalog.mts` has created the coupons/prices on the active account, no
  referral codes are minted (plain QR, no email block) and the voucher page shows "coming soon".

## Creator programme: commissions, payouts and 2x credit (2026-10-23)

Rules in `src/lib/creators.ts` (pure, checked by `src/lib/creators.check.mjs`); server code in
`src/lib/growth/creators.ts`; double-spend guard in the database (RPC `creator_withdraw`, checked by
`supabase/tests/creator_withdraw.check.sh`). UI: `src/components/dashboard/CreatorTab.tsx` (design approved 2026-10-23),
copy in `dashboard.creator` (es / ca / en / fr), dev harness `/es/dev/creator?state=default|new|saved|small`.

- **Invite-only:** an operator registers a creator in `/admin/creators` (login email + Instagram handle + their
  audience code `<NAME>10`, which must exist in Stripe with metadata `kind=audience`). Signing in to meapica.es with
  that email (verified, not a guest) makes the user a creator. Existing codes: `scripts/social/seed-creators.mjs`.
- **Link:** `https://meapica.es/<locale>/r/<CODE>` (same route as the referral link). The checkout pre-applies the
  10 % audience code on **any** format (the audience coupon has no product restriction), never on the creator's own
  checkout; an expired/used code falls back to a normal checkout. Because a pre-applied code hides Stripe's code
  field, it is NOT pre-applied when the buyer holds a code of their own (an unredeemed gift voucher they bought, or a
  creator 2x credit), and the buy panel of the preview shows "Código X del enlace, se aplica al pagar. ¿Tienes otro
  código?": the link drops the cookie at checkout and lets them type any code (same for referral links; a `MEA…`
  referral code is not announced on the PDF, where it never applies).
- **Commission:** 10 % of what the buyer paid without VAT (`amount_total - amount_tax`), per order paid with their
  audience code (recorded by the Stripe webhook, one row per order). Refunds (partial or full) recompute it with the
  VAT share of the refund taken off (amount re-read from Stripe, so late or out-of-order events can't overwrite it; a
  refund before the row exists is counted at insert). A lost chargeback voids it. A creator buying with their own code
  earns nothing. **Pending** until the order is `delivered` (a PDF: once its "book ready" email went out, since PDF
  orders stay `producing`), then **available**; refunded/cancelled = void.
- **Panel ("Creador" tab of the library, only for creators):** code card (copy code / copy `/r/` link), balance card
  (available in large type, green line with its value in books at 2x, tiles pending / paid out / spent, the transfer in
  progress, CTA "Gastar en libros ×2" and secondary "Cobrar por transferencia", disabled below 1 € / 20 €), the
  creator's 2x codes, a bar chart of books per week (last 6 Monday-Sunday weeks, Spain time, current week highlighted)
  and the sales list (format · date, amount paid, order status, commission, badge Pendiente / Disponible / Anulada;
  first 4, "Ver los N"; never buyer data).
- **Cash out** (sheet "Cobrar X €"): always the whole available balance (enforced by the RPC), min 20 €, with IBAN
  (mod-97 checked), holder name and NIF/NIE (check letter) or CIF. Next time the holder is prefilled and NIF / IBAN
  are shown masked ("Cambiar" to type new ones); the full values never go back to the browser. A green nudge shows
  the balance's value in books and opens the spend sheet. The amount is reserved at once; the owner gets an ops email
  (no bank data in it) and transfers by hand, then "Marcar pagado" (or "Cancelar", which releases the balance) in
  `/admin/creators`. IRPF withholding on payments to individuals: pending with the accountant.
- **Spend at 2x** (sheet "Gástalo en libros"): X € of available balance becomes a single-use code worth 2X € (`MEA` + 10
  chars, own Stripe coupon `meapica_creator_credit_<id>`, amount off, printed-book products only like the referral
  coupon, no expiry). Options: 10 € → 20 €, 20 € → 40 €, "Máximo: 24,95 € → 49,90 € (un libro de tapa dura)", only those
  the balance covers; below 24,95 € the last option is "Todo: X €"; nothing under 1 €; one line says another code can
  be created later when the balance exceeds 24,95 €. The sheet says the code is for one order, the difference is not
  kept, and converted balance can't be cashed out; then shows the code with "Copiar código". Not restricted to the
  creator's Stripe customer (Checkout uses `customer_email`), only single use. A credit whose Stripe code could not be
  created is retried on every panel load (a code text taken in Stripe gets a new one); the operator can cancel it in
  `/admin/creators` while it has no Stripe code (balance released).

## Customer reviews (2026-10-19)

Reviews live on our own site (owner decision 2026-10-19), with an optional Trustpilot link afterwards.

- **Request:** ONE email per order (es / ca / en / fr, story locale), sent by the daily cron `/api/cron/review-requests`:
  printed books 4 days after Gelato reports `delivered` (or, if it never does, `shipped` + carrier transit max from
  `product-facts.ts` as calendar days + 4); PDF orders 5 days after the book_ready email (before the 7-day PDF → papel
  offer). Only while the due date is at most 14 days old. Held from 30 Dec 2026 to 7 Jan 2027 (`REVIEW_HOLD`, owner
  2026-12-30): the Reyes presents are not opened yet; what falls due meanwhile goes out from 8 Jan. Never for refunded, disputed, cancelled orders, orders with a
  print problem, follow-on offer orders (extra copy / PDF upgrade), anonymised orders, buyers who ticked the checkout
  opt-out ("No quiero recibir ofertas…", whose note now also mentions review requests) or suppressed addresses. Kicker
  "Tu opinión", seller identity, why we write and an unsubscribe link + List-Unsubscribe headers. Rules:
  `src/lib/reviews/review-schedule.ts`.
- **Review page** `/[locale]/review?t=<signed link>` (no login, noindex): 1-5 stars, optional text (1000 chars), display
  name chosen by the customer (prefilled "Marta G." from the buyer name, 2-40 letters), unticked consent to publish.
  One review per order (a second submit shows "ya nos dejaste tu opinión"). Thank-you state offers "¿Nos dejas también
  una reseña en Trustpilot?" to every reviewer whatever the rating (Trustpilot forbids selective invites), only when
  `TRUSTPILOT_REVIEW_URL` (`src/lib/product-facts.ts`) is set: TODO owner, the profile does not exist yet.
- **Publish rule:** any rating WITH consent goes live at once; without consent it stays private (`pending`, never shown);
  a text containing a link is held as `pending` for the owner. The owner gets one email per review (operator alert)
  with a signed link to hide it (or publish a held one). SQL alternative: `update reviews set status='hidden' where id=…`.
- **Where they show:** home and the SEO landings (gifts / ages / themes), section "Lo que dicen las familias" above the
  FAQ: average + count over all published reviews and the 6 newest in full ("Compra verificada", date, original
  language). Rendered only when at least one review is published (no placeholder, no fake proof). The same data feeds
  `aggregateRating` + `review` in the Product JSON-LD of those pages only (Google: markup only for reviews visible on
  the page). Other pages with ProductJsonLd carry no review markup.
- **Privacy:** legal basis in the privacy policy (§4: legitimate interest for the single request, consent for
  publishing). Account erasure deletes the account's reviews.

## Waitlist (Pre-Launch Gate)

The entire site is gated behind a pre-launch waiting list when `WAITLIST_MODE=true`. This allows building an audience and collecting leads before the product is publicly available.

**How it works:**
- A full-screen waitlist page replaces the normal site content for all visitors
- Users submit their **name + email** to join the waiting list
- On submission, a **confirmation email** is sent via **Resend** (sending from `pedidos@meapica.es`)
- Subscriber data is stored in the **`newsletter_subscribers`** table in Supabase
- A **live subscriber counter** is displayed on the waitlist page to create social proof
- Available in all **4 languages** (ES, CA, EN, FR) via next-intl

**Team access bypass:**
- A secret access code can be passed as a query parameter to bypass the waitlist gate
- The code is set via the `WAITLIST_ACCESS_CODE` env var
- Once entered, a cookie is set so the team member can navigate freely without re-entering the code

**Disabling the waitlist:**
- Set `WAITLIST_MODE=false` (or remove the env var) to open the site to all visitors

---

## Saga System (Post-MVP)

Three saga types for returning customers:

| Type | Description | Example |
|------|-------------|---------|
| Linear | Continuous story across multiple books | "The Space Chronicles" parts 1, 2, 3 |
| Episodic | Same character, independent adventures | Different templates with the same hero |
| Progression | Character grows/evolves across books | Hero gains skills, companions, achievements |

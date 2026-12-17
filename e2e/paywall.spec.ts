import { test, expect, type Page, type Route } from "@playwright/test";
import { BLACK_FRIDAY } from "../src/lib/black-friday";
import es from "../src/messages/es.json";

// Paywall (screen 6) — every backend call is mocked (shared prod Supabase locally).
//   npx playwright test e2e/paywall.spec.ts

const SHOTS = process.env.SHOTS_DIR ?? "test-results/paywall";
const STORY_ID = "11111111-2222-4333-8444-666666666666";
const CHARACTER_ID = "c0ffee00-0000-4000-8000-000000000001";

const VIEWPORTS = {
  desktop: { viewport: { width: 1440, height: 900 } },
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
} as const;

const COPY = {
  es: { pdfOnly: /Solo el PDF/, accept: "Acepto y voy al pago", back: "Volver", outdated: /ya no se puede comprar/, recreate: /Crear de nuevo/, delivery: /Llega entre el/, teaser: /Faltan 9 ilustraciones/, readAll: /Lee el principio de su historia/ },
  ca: { pdfOnly: /Només el PDF/, accept: "Accepto i vaig al pagament", back: "Tornar", outdated: /ja no es pot comprar/, recreate: /Crear de nou/, delivery: /Arriba entre el/, teaser: /Falten 9 il·lustracions/, readAll: /Llegeix el principi de la seva història/ },
} as const;
type Locale = keyof typeof COPY;

const b64url = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
const USER = { id: "9f1c2d3e-0000-4000-8000-000000000002", aud: "authenticated", role: "authenticated", is_anonymous: true, app_metadata: { provider: "anonymous" }, user_metadata: {}, created_at: new Date().toISOString() };
function session() {
  const exp = Math.floor(Date.now() / 1000) + 86400;
  return { access_token: `${b64url({ alg: "HS256" })}.${b64url({ sub: USER.id, exp, role: "authenticated" })}.sig`, token_type: "bearer", expires_in: 86400, expires_at: exp, refresh_token: "r", user: USER };
}
const ART = (f: string) => `/images/path/space/${f}.webp`;

function story(withPlan: boolean) {
  return {
    id: STORY_ID,
    status: "preview",
    character_id: CHARACTER_ID,
    template_id: "space",
    title: "Lucía y el jardín de las estrellas",
    cover_image_url: ART("space-c1-crystal"),
    character_portrait_url: null,
    dedication_text: null,
    sender_name: null,
    generated_text: {
      bookTitle: "Lucía y el jardín de las estrellas",
      synopsis: "Una aventura entre estrellas.",
      finalMessage: "Fin.",
      scenes: Array.from({ length: 12 }, (_, i) => ({ sceneNumber: i + 1, title: `Escena ${i + 1}`, text: `Texto de la escena ${i + 1}.`, imagePrompt: "", type: "scene" })),
      ...(withPlan ? { imagePlan: { bible: "x" } } : {}),
    },
    characters: { name: "Lucía", age: 6, gender: "girl", city: null, interests: [], favorite_color: "#E53935", favorite_companion: null, future_dream: null, avatar_url: null, hair_color: null, skin_tone: null, eye_color: null, hairstyle: null },
    story_illustrations: ["space-c1-ship", "space-c2ship-garden", "space-c2ship-bridge"].map((f, i) => ({ scene_number: i + 1, image_url: ART(f), status: "ready" })),
  };
}

async function mockApi(page: Page, opts: { withPlan: boolean; checkoutError?: string; packReyes?: string }) {
  const checkoutBodies: Record<string, unknown>[] = [];
  await page.route(/\/auth\/v1\//, (route: Route) =>
    route.request().url().includes("/user") ? route.fulfill({ json: USER }) : route.fulfill({ json: session() }),
  );
  await page.route(/\/api\//, async (route: Route) => {
    const url = new URL(route.request().url());
    if (url.pathname === `/api/stories/${STORY_ID}`) return route.fulfill({ json: story(opts.withPlan) });
    if (url.pathname === `/api/stories/${STORY_ID}/share`) return route.fulfill({ json: { path: "/es/preview/token" } });
    if (url.pathname === "/api/checkout/promotion") return route.fulfill({ json: { packReyes: opts.packReyes ?? null } });
    if (url.pathname === "/api/checkout") {
      checkoutBodies.push(route.request().postDataJSON());
      if (opts.checkoutError) return route.fulfill({ status: 409, json: { error: opts.checkoutError } });
      return route.fulfill({ json: { url: "http://localhost:3013/__stripe_mock" } });
    }
    return route.fulfill({ status: 404, json: { error: "unmocked" } });
  });
  await page.route("**/__stripe_mock", (route) => route.fulfill({ contentType: "text/html", body: "<h1>stripe</h1>" }));
  return checkoutBodies;
}

function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  return errors;
}

const section = (page: Page) => page.locator("#checkout-section");
const format = (page: Page, key: "hardcover" | "softcover" | "digital_pdf") => page.getByTestId(`format-${key}`);
const extra = (page: Page) => page.getByTestId("extra-copy");
const mainCta = (page: Page) => page.getByTestId("checkout-cta");
const sticky = (page: Page) => page.getByTestId("sticky-buy").locator("button");

for (const [vpName, vp] of Object.entries(VIEWPORTS)) {
  for (const locale of ["es", "ca"] as Locale[]) {
    test.describe(`${locale} ${vpName}`, () => {
      test.use(vp);

      test(`formats, extra copy per format, consent gate, checkout body [${locale} ${vpName}]`, async ({ page }) => {
        const errors = trackErrors(page);
        const bodies = await mockApi(page, { withPlan: true });
        const c = COPY[locale];
        // List prices: the day before the Black Friday window (dev ?now=, src/lib/black-friday.ts).
        await page.goto(`/${locale}/create/${STORY_ID}/preview?now=2026-11-12`);
        await section(page).waitFor();
        await section(page).scrollIntoViewIfNeeded();
        await expect(page.getByTestId("black-friday")).toHaveCount(0);

        // Softcover pre-selected (the "desde" price of the sticky bar); delivery date next to
        // the CTA; VAT next to every price.
        await expect(format(page, "softcover").locator("input")).toBeChecked();
        await expect(mainCta(page)).toContainText(/34,90\s*€/);
        await expect(section(page).getByTestId("delivery-line")).toContainText(c.delivery);
        // Under the pay button: the on-time guarantee (2026-11-21, both cut-offs open on 12 Nov) and the ways to pay.
        await expect(page.getByTestId("guarantee")).toContainText(
          locale === "es"
            ? /Llega a tiempo o te devolvemos el dinero[\s\S]*7 de diciembre[\s\S]*Nochebuena[\s\S]*16 de diciembre[\s\S]*Reyes/
            : /Arriba a temps o et tornem els diners[\s\S]*7 de desembre[\s\S]*nit de Nadal[\s\S]*16 de desembre[\s\S]*Reis/,
        );
        await expect(page.getByTestId("pay-methods")).toContainText(/Bizum[\s\S]*Apple Pay[\s\S]*Google Pay/);
        // Second decider: both WhatsApp buttons carry the message and the share link.
        const wa = page.getByTestId("whatsapp-partner");
        await expect(wa).toHaveAttribute("href", /^https:\/\/wa\.me\/\?text=.*preview%2Ftoken/);
        await expect(page.getByTestId("whatsapp-grandparents")).toHaveAttribute("href", /^https:\/\/wa\.me\/\?text=/);
        await expect(format(page, "hardcover")).toContainText(/49,90\s*€/);
        await expect(format(page, "hardcover")).toContainText(/IVA incl/);

        // Extra copy follows the book's format.
        await expect(extra(page)).toContainText("19,90");
        await format(page, "hardcover").click();
        await expect(extra(page)).toContainText("29,90");
        await format(page, "softcover").click();
        await expect(extra(page)).toContainText("19,90");
        await extra(page).click();
        await expect(mainCta(page)).toContainText(/54,80\s*€/); // 34,90 + 19,90
        await format(page, "hardcover").click();
        await expect(mainCta(page)).toContainText(/79,80\s*€/);
        // PDF as the visible third row, with the price of the printed book afterwards.
        await expect(page.getByTestId("pdf-credit")).toContainText(/25,00\s*€.*40,00\s*€/);
        await format(page, "digital_pdf").click();
        await expect(format(page, "digital_pdf").locator("input")).toBeChecked();
        await expect(extra(page)).toHaveCount(0);
        await expect(mainCta(page)).toContainText(/9,90\s*€/);
        await format(page, "hardcover").click();
        await extra(page).click();

        // No consent → the sheet asks for it (no request); "Volver" closes it, nothing is ticked.
        await mainCta(page).click();
        await expect(page.getByTestId("consent-accept")).toHaveText(c.accept);
        await expect(page.getByTestId("consent-sheet-text")).toBeVisible();
        expect(bodies).toHaveLength(0);
        await page.screenshot({ path: `${SHOTS}/${locale}-${vpName}-consent-sheet.png` });
        await page.getByRole("dialog").getByText(c.back, { exact: true }).click();
        await expect(page.getByTestId("consent-accept")).toHaveCount(0);
        await expect(page.locator("#withdrawal-consent input")).not.toBeChecked();

        // Ticked in the panel → straight to Stripe, no sheet.
        await page.locator("#withdrawal-consent input").check();
        await mainCta(page).click();
        await page.waitForURL("**/__stripe_mock");
        expect(bodies).toHaveLength(1);
        expect(bodies[0]).toMatchObject({ storyId: STORY_ID, format: "hardcover", addons: ["extra_copy"], locale, withdrawalConsent: true });
        expect(errors).toEqual([]);
      });

      test(`fresh book: the reveal shows the printed book with its title [${locale} ${vpName}]`, async ({ page }) => {
        await mockApi(page, { withPlan: true });
        await page.addInitScript((id) => sessionStorage.setItem("meapica_fresh_book", id), STORY_ID);
        await page.goto(`/${locale}/create/${STORY_ID}/preview`);
        const reveal = page.locator("button.fixed.inset-0");
        await expect(reveal).toBeVisible();
        await expect(reveal.locator("[data-format=hardcover]")).toBeVisible();
        await page.waitForTimeout(1200);
        await page.screenshot({ path: `${SHOTS}/${locale}-${vpName}-reveal.png` });
        await expect(reveal).toHaveCount(0, { timeout: 8_000 });
      });

      test(`preview ends on the free scenes, then the art still to paint + printed book [${locale} ${vpName}]`, async ({ page }) => {
        await mockApi(page, { withPlan: true });
        await page.goto(`/${locale}/create/${STORY_ID}/preview`);
        await section(page).waitFor();
        // Said up front, not only on the last page: this is the beginning of a longer book.
        await expect(page.getByTestId("preview-intro")).toContainText(locale === "es" ? /Lee el principio de su historia\. 3 de 12 escenas ya están pintadas/ : /Llegeix el principi de la seva història\. 3 de 12 escenes ja estan pintades/);
        await page.screenshot({ path: `${SHOTS}/${locale}-${vpName}-preview-top.png` });
        await expect(page.getByText(COPY[locale].teaser)).toHaveCount(1);
        await expect(page.getByText(COPY[locale].readAll)).toHaveCount(1);
        // Owner decision 2026-12-17: no "por pintar" pages; the locked scenes are only listed on the teaser.
        await expect(page.getByText("Texto de la escena 12.", { exact: true })).toHaveCount(0);
        await expect(page.getByTestId("locked-art")).toHaveCount(0);
        await expect(page.getByText(/Desbloquear cuento|Desbloquejar conte/)).toHaveCount(0);
        await expect(page.getByTestId("checkout-cta")).toHaveCount(1);
      });

      test(`ways out come after the FAQ, below the price [${locale} ${vpName}]`, async ({ page }) => {
        await mockApi(page, { withPlan: true });
        await page.goto(`/${locale}/create/${STORY_ID}/preview`);
        await section(page).waitFor();
        await page.waitForTimeout(3500); // one-shot reveal overlay
        const y = (sel: string) => page.locator(sel).first().evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
        const cta = await y('[data-testid="checkout-cta"]');
        const faq = await y('[aria-labelledby="preview-faq-title"]');
        const later = await y('[data-testid="decide-later"]');
        expect(cta).toBeLessThan(faq);
        expect(faq).toBeLessThan(later);
        // Phones: the email reminder is the last block; desktop keeps it under the book.
        if (vpName === "mobile") expect(later).toBeLessThan(await y('[data-testid="send-preview"]'));
        await expect(page.getByTestId("send-preview")).toHaveCount(1);
        await page.screenshot({ path: `${SHOTS}/${locale}-${vpName}-full.png`, fullPage: true });
      });

      if (vpName === "mobile") {
        test(`sticky bar: formats first, then the consent sheet, accepted there → Stripe [${locale}]`, async ({ page }) => {
          const bodies = await mockApi(page, { withPlan: true });
          await page.goto(`/${locale}/create/${STORY_ID}/preview`);
          await section(page).waitFor();
          await page.waitForTimeout(500);
          await expect(sticky(page)).toBeVisible();
          // 1st tap: the format choice comes into view (below the sticky header).
          await sticky(page).click();
          await expect(page.locator("#formats")).toBeInViewport();
          await expect(page.getByTestId("consent-accept")).toHaveCount(0);
          const top = await page.locator("#formats").evaluate((el) => el.getBoundingClientRect().top);
          const header = await page.locator("header").evaluate((el) => el.getBoundingClientRect().bottom);
          expect(top).toBeGreaterThanOrEqual(header);
          // Choose → back to the top → the sticky pays; without consent the sheet asks for it.
          await format(page, "softcover").click();
          await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
          await expect(sticky(page)).toBeVisible();
          await sticky(page).click();
          await expect(page.getByTestId("consent-accept")).toBeVisible();
          expect(bodies).toHaveLength(0);
          // Accepting in the sheet is the express consent → Stripe.
          await page.getByTestId("consent-accept").click();
          await page.waitForURL("**/__stripe_mock");
          expect(bodies[0]).toMatchObject({ format: "softcover", withdrawalConsent: true });
        });
      }

      test(`outdated preview can't be bought [${locale} ${vpName}]`, async ({ page }) => {
        const errors = trackErrors(page);
        await mockApi(page, { withPlan: false });
        await page.goto(`/${locale}/create/${STORY_ID}/preview`);
        await expect(page.getByText(COPY[locale].outdated)).toBeVisible();
        await expect(page.locator("#withdrawal-consent")).toHaveCount(0);
        const link = page.getByRole("link", { name: COPY[locale].recreate });
        await expect(link).toHaveAttribute("href", new RegExp(`/create\\?characterId=${CHARACTER_ID}`));
        await section(page).scrollIntoViewIfNeeded();
        await page.screenshot({ path: `${SHOTS}/${locale}-${vpName}-outdated.png` });
        expect(errors).toEqual([]);
      });
    });
  }
}

// Seasonal −20 % (src/lib/black-friday.ts, Black Friday then the Christmas offer): 20 % on the book
// line only, struck list price + Omnibus line per format, "otro código" for everyone, back to list
// prices the day after BLACK_FRIDAY.to. Dates and labels come from the constants and es.json, so a
// new window or label needs no test change.
const OFFER_LAST_DAY = BLACK_FRIDAY.to;
const DAY_AFTER_OFFER = new Date(Date.parse(`${BLACK_FRIDAY.to}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
const offerEnd = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-ES", { timeZone: "UTC", ...o }).format(new Date(`${BLACK_FRIDAY.to}T00:00:00Z`));
const OFFER_END_SHORT = offerEnd({ day: "numeric", month: "numeric" }); // "22/12"
const OFFER_END_LONG = offerEnd({ day: "numeric", month: "long" }); // "22 de diciembre"
const fill = (msg: string, date: string) => msg.replace("{date}", date);

for (const [vpName, vp] of Object.entries(VIEWPORTS)) {
  test.describe(`black friday ${vpName}`, () => {
    test.use(vp);

    test(`sale prices, extra copy at full price, own code [es ${vpName}]`, async ({ page }) => {
      const errors = trackErrors(page);
      const bodies = await mockApi(page, { withPlan: true });
      await page.goto(`/es/create/${STORY_ID}/preview?now=${OFFER_LAST_DAY}`);
      await section(page).waitFor();
      if (vpName === "mobile") {
        // Sticky bar "desde": struck list price + sale price, not cut off at 390 px.
        const bar = page.getByTestId("sticky-buy");
        await expect(bar).toBeVisible();
        await expect(bar).toContainText(/34,90\s*€\s*27,92\s*€/);
        const line = bar.locator("p").first();
        expect(await line.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
        await bar.screenshot({ path: `${SHOTS}/es-mobile-black-friday-sticky.png` });
      }
      await section(page).scrollIntoViewIfNeeded();

      await expect(page.getByTestId("black-friday")).toContainText(es.blackFriday.label);
      await expect(page.getByTestId("black-friday")).toContainText(fill(es.blackFriday.untilShort, OFFER_END_SHORT));
      await expect(page.getByTestId("code-note")).toContainText(fill(es.blackFriday.panelDetail, OFFER_END_LONG));
      await expect(page.getByTestId("sale-softcover")).toContainText(/34,90\s*€\s*27,92\s*€/);
      await expect(page.getByTestId("sale-hardcover")).toContainText(/49,90\s*€\s*39,92\s*€/);
      await expect(page.getByTestId("lowest30-softcover")).toHaveText(/Precio más bajo de los últimos 30 días: 34,90\s*€/);
      await expect(page.getByTestId("lowest30-hardcover")).toHaveText(/Precio más bajo de los últimos 30 días: 49,90\s*€/);
      await expect(format(page, "softcover")).toContainText(/IVA incl/);
      await expect(mainCta(page)).toContainText(/27,92\s*€/);
      // The extra copy is not discounted: 27,92 + 19,90.
      await extra(page).click();
      await expect(mainCta(page)).toContainText(/47,82\s*€/);
      await extra(page).click();
      await format(page, "digital_pdf").click();
      await expect(mainCta(page)).toContainText(/7,92\s*€/);
      await format(page, "softcover").click();
      if (vpName === "mobile") await page.screenshot({ path: `${SHOTS}/es-${vpName}-black-friday.png`, fullPage: true });
      else await section(page).screenshot({ path: `${SHOTS}/es-${vpName}-black-friday.png` });

      // "¿Tienes una tarjeta regalo u otro código?" → no pre-applied code, list price on the button; undo works.
      await page.getByRole("button", { name: /tarjeta regalo u otro código/ }).click();
      await expect(page.getByTestId("code-note")).toContainText(/no se acumula/);
      await expect(mainCta(page)).toContainText(/34,90\s*€/);
      await page.getByRole("button", { name: /Volver al −20/ }).click();
      await expect(mainCta(page)).toContainText(/27,92\s*€/);
      await page.getByRole("button", { name: /tarjeta regalo u otro código/ }).click();
      await page.locator("#withdrawal-consent input").check();
      await mainCta(page).click();
      await page.waitForURL("**/__stripe_mock");
      expect(bodies[0]).toMatchObject({ format: "softcover", ownCode: true });
      expect(errors).toEqual([]);
    });

    test(`day after the offer: list prices again [es ${vpName}]`, async ({ page }) => {
      await mockApi(page, { withPlan: true });
      await page.goto(`/es/create/${STORY_ID}/preview?now=${DAY_AFTER_OFFER}`);
      await section(page).waitFor();
      await expect(page.getByTestId("black-friday")).toHaveCount(0);
      await expect(page.getByTestId("sale-softcover")).toHaveCount(0);
      await expect(mainCta(page)).toContainText(/34,90\s*€/);
    });
  });
}

// Pack Reyes (2026-12-01): a buyer holding a usable code sees the 19,90 € /api/checkout will apply
// (GET /api/checkout/promotion), on the row, the button and the sticky bar; "otro código" drops it.
test.describe("pack reyes mobile", () => {
  test.use(VIEWPORTS.mobile);
  test("Pack Reyes code: 19,90 € on softcover before Stripe", async ({ page }) => {
    const errors = trackErrors(page);
    const bodies = await mockApi(page, { withPlan: true, packReyes: "MEARTEST123" });
    await page.goto(`/es/create/${STORY_ID}/preview?now=2026-12-01`);
    await section(page).waitFor();
    await expect(page.getByTestId("sticky-buy")).toContainText(/desde 19,90\s*€/i);
    await section(page).scrollIntoViewIfNeeded();
    await format(page, "softcover").click();
    await expect(page.getByTestId("pack-reyes-price")).toContainText(/34,90\s*€\s*19,90\s*€/);
    await expect(page.getByTestId("pack-reyes-note")).toHaveText("Tu código MEARTEST123 del 2.º libro se aplica automáticamente al pagar.");
    await expect(format(page, "softcover")).toContainText("IVA incluido");
    await expect(page.getByTestId("second-book-promo")).toHaveCount(0);
    await expect(mainCta(page)).toContainText(/19,90\s*€/);
    await extra(page).click();
    await expect(mainCta(page)).toContainText(/39,80\s*€/); // the extra copy stays at full price
    await extra(page).click();
    await page.screenshot({ path: `${SHOTS}/es-mobile-pack-reyes.png`, fullPage: true });
    // Hardcover unchanged (Christmas −20 %).
    await format(page, "hardcover").click();
    await expect(mainCta(page)).toContainText(/39,92\s*€/);
    await format(page, "softcover").click();
    // Typing their own code: list price, then back to the code.
    await page.getByRole("button", { name: /tarjeta regalo u otro código/ }).click();
    await expect(mainCta(page)).toContainText(/34,90\s*€/);
    await page.getByRole("button", { name: "Usar mi código MEARTEST123" }).click();
    await expect(mainCta(page)).toContainText(/19,90\s*€/);
    await page.locator("#withdrawal-consent input").check();
    await mainCta(page).click();
    await page.waitForURL("**/__stripe_mock");
    expect(bodies[0]).toMatchObject({ format: "softcover", ownCode: false });
    expect(errors).toEqual([]);
  });
});

// On-time guarantee (2026-11-21, src/lib/shipping.ts openGuaranteeCutoffs): printed formats only,
// never a promise for a cut-off already gone.
test("guarantee follows the open cut-offs and the format", async ({ page }) => {
  await mockApi(page, { withPlan: true });
  await page.goto(`/es/create/${STORY_ID}/preview?now=2026-12-15`);
  await section(page).waitFor();
  const box = page.getByTestId("guarantee");
  // 2026: the Reyes promise ended with the orders of 16 Dec (CUTOFF_OVERRIDES), Gelato estimated up to 7 Jan after it.
  await expect(box).toContainText(/Pide el libro impreso hasta el 16 de diciembre y llega para Reyes/);
  await expect(box).not.toContainText("Nochebuena");
  await format(page, "digital_pdf").click();
  await expect(box).toHaveCount(0);
  await page.locator("summary", { hasText: "¿Y si llega tarde o con algún problema?" }).click();
  await expect(page.getByText(/30 días siguientes a recibirlo[\s\S]*hasta el 16 de diciembre/)).toBeVisible();

  await page.goto(`/es/create/${STORY_ID}/preview?now=2026-12-17`);
  await section(page).waitFor();
  await expect(page.getByTestId("guarantee")).toHaveCount(0);
  await expect(page.getByTestId("reprint-guarantee")).toBeVisible();
});

test("hero and ad landing: one guarantee line near the price while a cut-off is open", async ({ page }) => {
  await page.goto("/es?now=2026-11-20");
  await expect(page.getByTestId("guarantee-line").first()).toHaveText(/Llega para Nochebuena o te devolvemos el dinero · pide hasta el 7 de diciembre/);
  await page.goto("/ca?now=2026-12-15");
  await expect(page.getByTestId("guarantee-line").first()).toHaveText(/Arriba per a Reis o et tornem els diners · demana'l fins al 16 de desembre/);
  await page.goto("/es/l/soy-yo?now=2026-11-20");
  await expect(page.getByTestId("guarantee-line")).toHaveText(/Llega para Nochebuena o te devolvemos el dinero/);
  await page.goto("/es?now=2026-12-17");
  await expect(page.locator("h1").first()).toBeVisible();
  await expect(page.getByTestId("guarantee-line")).toHaveCount(0);
});

test("server says preview_outdated → outdated notice", async ({ page }) => {
  await mockApi(page, { withPlan: true, checkoutError: "preview_outdated" });
  await page.goto(`/es/create/${STORY_ID}/preview`);
  await section(page).waitFor();
  await page.locator("#withdrawal-consent input").check();
  await mainCta(page).click();
  await expect(page.getByText(COPY.es.outdated)).toBeVisible();
});

test.describe("¿Qué te frena? (one-tap question at the end of the book, never while reading)", () => {
  test.use(VIEWPORTS.mobile);

  /** Flip to the last spread (chapters still to paint + the printed book). */
  async function toBookEnd(page: Page) {
    const next = page.getByTestId("book-next");
    for (let i = 0; i < 12 && (await next.isEnabled()); i++) {
      await next.click();
      await page.clock.runFor(900);
    }
    await expect(next).toBeDisabled();
  }

  test("not while reading; at the end it shows once, saves the answer, never covers the buy bar", async ({ page }) => {
    await mockApi(page, { withPlan: true });
    const answers: unknown[] = [];
    await page.route(`**/api/stories/${STORY_ID}/feedback`, (route) => {
      answers.push(route.request().postDataJSON());
      return route.fulfill({ json: { ok: true } });
    });
    await page.clock.install();
    await page.goto(`/es/create/${STORY_ID}/preview`);
    await section(page).waitFor();
    const box = page.getByTestId("preview-feedback");
    // The old 45 s timer is gone: time alone never asks.
    await page.clock.runFor(90_000);
    await expect(box).toHaveCount(0);
    await toBookEnd(page);
    // The buttons under the book come first; the question a few seconds later.
    await page.clock.runFor(3_000);
    await expect(box).toHaveCount(0);
    await expect(page.getByTestId("preview-end-actions")).toBeVisible();
    await page.clock.runFor(7_000);
    await expect(box).toBeVisible();
    // The sticky buy bar stays fully usable under it.
    const bar = await page.getByTestId("sticky-buy").boundingBox();
    const card = await box.boundingBox();
    expect(card!.y + card!.height).toBeLessThanOrEqual(bar!.y);
    await page.screenshot({ path: `${SHOTS}/es-mobile-feedback.png` });
    await box.getByRole("button", { name: "El precio" }).click();
    await expect(box).toContainText("¡Gracias!");
    expect(answers).toEqual([{ reason: "price", locale: "es" }]);
    await page.clock.runFor(3_000);
    await expect(box).toHaveCount(0);
    // Once per story and device.
    await page.reload();
    await section(page).waitFor();
    await toBookEnd(page);
    await page.clock.runFor(12_000);
    await expect(box).toHaveCount(0);
  });

  test("\"No se parece\" opens the look sheet right away", async ({ page }) => {
    await mockApi(page, { withPlan: true });
    await page.route(`**/api/stories/${STORY_ID}/feedback`, (route) => route.fulfill({ json: { ok: true } }));
    await page.clock.install();
    await page.goto(`/es/create/${STORY_ID}/preview`);
    await section(page).waitFor();
    await toBookEnd(page);
    await page.clock.runFor(10_000);
    const box = page.getByTestId("preview-feedback");
    await box.getByRole("button", { name: /No se parece/ }).click();
    await expect(box).toHaveCount(0);
    await expect(page.getByRole("dialog")).toBeVisible();
  });

  test("a pay click cancels the question", async ({ page }) => {
    await mockApi(page, { withPlan: true });
    await page.clock.install();
    await page.goto(`/es/create/${STORY_ID}/preview`);
    await section(page).waitFor();
    await page.getByTestId("checkout-cta").click();
    // The pay click opens the consent sheet; the parent closes it and keeps reading.
    await page.getByRole("dialog").waitFor();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await toBookEnd(page);
    await page.clock.runFor(12_000);
    await expect(page.getByTestId("preview-feedback")).toHaveCount(0);
  });

  test("desktop: leaving through the top asks at once", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await mockApi(page, { withPlan: true });
    await page.route(`**/api/stories/${STORY_ID}/feedback`, (route) => route.fulfill({ json: { ok: true } }));
    await page.clock.install();
    await page.goto(`/es/create/${STORY_ID}/preview`);
    await section(page).waitFor();
    const box = page.getByTestId("preview-feedback");
    await page.clock.runFor(30_000);
    await expect(box).toHaveCount(0);
    await page.evaluate(() => document.dispatchEvent(new MouseEvent("mouseout", { clientY: -1, bubbles: true })));
    await page.clock.runFor(500);
    await expect(box).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/es-desktop-feedback-exit.png` });
  });

  test("end of the book: adjust the look or save it by email", async ({ page }) => {
    await mockApi(page, { withPlan: true });
    await page.clock.install();
    await page.goto(`/es/create/${STORY_ID}/preview`);
    await section(page).waitFor();
    const actions = page.getByTestId("preview-end-actions");
    await expect(actions).toHaveCount(0);
    await toBookEnd(page);
    await expect(actions).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/es-mobile-end-actions.png` });
    await page.getByTestId("end-save-email").click();
    await expect(page.locator("#send-preview-email input[type=email]")).toBeFocused();
    await page.getByTestId("end-adjust-look").click();
    await expect(page.getByRole("dialog")).toBeVisible();
  });
});

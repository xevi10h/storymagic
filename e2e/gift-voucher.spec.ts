import { test, expect } from "@playwright/test";
import { BLACK_FRIDAY } from "../src/lib/black-friday";
import es from "../src/messages/es.json";

// Gift voucher page during / after Black Friday (src/lib/black-friday.ts, 2026-11-21: −20 % on cards too).
// Server-rendered from the TEST Stripe account (getPromotionSetup); the checkout call is mocked.
//   npx playwright test e2e/gift-voucher.spec.ts
// Dates come from BLACK_FRIDAY and the copy from es.json, so a new window or label needs no test change.

const OFFER_LAST_DAY = BLACK_FRIDAY.to;
const DAY_AFTER_OFFER = new Date(Date.parse(`${BLACK_FRIDAY.to}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
const OFFER_END_LONG = new Intl.DateTimeFormat("es-ES", { timeZone: "UTC", day: "numeric", month: "long" }).format(new Date(`${BLACK_FRIDAY.to}T00:00:00Z`)); // "22 de diciembre"
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const lowest30 = (amount: string) => new RegExp(`${escapeRe(es.blackFriday.lowest30.replace("{price}", ""))}${amount}\\s*€`);

test("seasonal offer: struck list price, sale price, Omnibus line, sale price on the button", async ({ page }) => {
  let body: unknown = null;
  await page.route("**/api/gift-voucher/checkout", (route) => {
    body = route.request().postDataJSON();
    return route.fulfill({ json: { url: "http://localhost:3013/__stripe_mock" } });
  });
  await page.route("**/__stripe_mock", (route) => route.fulfill({ contentType: "text/html", body: "<h1>stripe</h1>" }));
  await page.goto(`/es/gift-voucher?now=${OFFER_LAST_DAY}`);
  test.skip((await page.getByTestId("gift-voucher-unavailable").count()) > 0, "vouchers not set up on this Stripe account");
  await expect(page.getByTestId("voucher-price-hardcover")).toHaveText(/49,90\s*€\s*39,92\s*€/);
  await expect(page.getByTestId("voucher-price-softcover")).toHaveText(/34,90\s*€\s*27,92\s*€/);
  await expect(page.getByTestId("voucher-price-digital_pdf")).toHaveText(/9,90\s*€\s*7,92\s*€/);
  const offerLine = page.getByTestId("voucher-black-friday");
  await expect(offerLine).toContainText(es.blackFriday.label);
  await expect(offerLine).toContainText(es.blackFriday.untilShort.replace("{date}", OFFER_END_LONG));
  await expect(offerLine).toContainText(lowest30("49,90"));
  await expect(page.getByTestId("voucher-buy")).toContainText(/39,92\s*€/);
  await page.getByTestId("voucher-format-softcover").click();
  await expect(offerLine).toContainText(lowest30("34,90"));
  await expect(page.getByTestId("voucher-buy")).toContainText(/27,92\s*€/);
  await page.getByTestId("voucher-buy").click();
  await page.waitForURL("**/__stripe_mock");
  expect(body).toMatchObject({ format: "softcover", locale: "es" });
});

test("day after the offer: list prices, no offer line", async ({ page }) => {
  await page.goto(`/es/gift-voucher?now=${DAY_AFTER_OFFER}`);
  test.skip((await page.getByTestId("gift-voucher-unavailable").count()) > 0, "vouchers not set up on this Stripe account");
  await expect(page.getByTestId("voucher-price-hardcover")).toHaveText(/^49,90\s*€$/);
  await expect(page.getByTestId("voucher-black-friday")).toHaveCount(0);
  await expect(page.getByTestId("voucher-buy")).toContainText(/49,90\s*€/);
});

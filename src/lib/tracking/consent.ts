// Cookie consent (LSSI art. 22.2 + AEPD cookie guide): nothing that is not strictly necessary
// runs before the visitor says so. Two purposes, chosen together ("Aceptar" / "Rechazar") or one
// by one ("Configurar"): analytics (Google Analytics, PostHog) and ads (Meta/TikTok pixels, UTMs).
// Shared by client and server — no server-only imports here.

import { POSTHOG_KEY, capturePosthog } from "./posthog";
import { trackFunnel } from "./vercel-analytics";

export const CONSENT_COOKIE = "meapica_consent";
export const UTM_COOKIE = "meapica_utm";
export const CONSENT_OPEN_EVENT = "meapica:consent-open";
export const CONSENT_CHANGE_EVENT = "meapica:consent-change";

/** "granted" = both purposes, "denied" = none, "analytics" / "ads" = only that purpose. */
export type Consent = "granted" | "denied" | "analytics" | "ads";
export type ConsentCategory = "analytics" | "ads";

/** Whether a stored choice covers a purpose. No choice yet = nothing allowed. */
export function consentAllows(consent: Consent | null | undefined, category: ConsentCategory): boolean {
  return consent === "granted" || consent === category;
}

/** The stored value for a per-purpose choice (second layer of the banner). */
export function consentFromChoices(choices: Record<ConsentCategory, boolean>): Consent {
  if (choices.analytics && choices.ads) return "granted";
  return choices.analytics ? "analytics" : choices.ads ? "ads" : "denied";
}

// AEPD: re-ask at most every 24 months; 12 is the common practice.
const MAX_AGE_S = 60 * 60 * 24 * 365;

export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "";
export const TIKTOK_PIXEL_ID = process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID ?? "";
export const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID ?? "";
/** A pixel / GA4 / PostHog id configured = non-essential tracking exists = the banner is needed at all. */
export const ADS_TRACKING_ENABLED = META_PIXEL_ID !== "" || TIKTOK_PIXEL_ID !== "" || GA4_ID !== "" || POSTHOG_KEY !== "";

/** GA4 cookie names: `_ga` (client id) and `_ga_<stream suffix>` (session). */
export const GA_SESSION_COOKIE = GA4_ID ? `_ga_${GA4_ID.replace(/^G-/, "")}` : "";

export function parseConsent(value: string | undefined | null): Consent | null {
  return value === "granted" || value === "denied" || value === "analytics" || value === "ads" ? value : null;
}

function readCookie(name: string): string | null {
  const hit = document.cookie.split("; ").find((c) => c.startsWith(`${name}=`));
  return hit ? decodeURIComponent(hit.slice(name.length + 1)) : null;
}

function writeCookie(name: string, value: string, maxAge: number) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

export function getConsent(): Consent | null {
  return parseConsent(readCookie(CONSENT_COOKIE));
}

export function setConsent(consent: Consent) {
  writeCookie(CONSENT_COOKIE, consent, MAX_AGE_S);
  // Withdrawal: drop what was stored under a previous, wider choice.
  // ponytail: host-only + apex domain covers how the pixels set their cookies.
  const stale = [
    ...(consentAllows(consent, "ads") ? [] : ["_fbp", "_fbc", "_ttp", "ttclid", "_tt_enable_cookie", UTM_COOKIE]),
    ...(consentAllows(consent, "analytics") ? [] : ["_ga", GA_SESSION_COOKIE]),
  ].filter(Boolean);
  for (const name of stale) {
    document.cookie = `${name}=; Path=/; Max-Age=0`;
    document.cookie = `${name}=; Path=/; Max-Age=0; Domain=.${location.hostname.replace(/^www\./, "")}`;
  }
  window.dispatchEvent(new CustomEvent(CONSENT_CHANGE_EVENT, { detail: consent }));
}

// ttclid: TikTok's click id, sent back with the server-side purchase.
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "ttclid"] as const;

/** Last-touch UTMs (+ ttclid) → first-party cookie (30 days), read by /api/checkout into Stripe metadata. */
export function captureUtm(search: string) {
  const params = new URLSearchParams(search);
  const utm: Record<string, string> = {};
  for (const key of UTM_KEYS) {
    const v = params.get(key);
    if (v) utm[key] = v.slice(0, 100);
  }
  if (Object.keys(utm).length > 0) writeCookie(UTM_COOKIE, JSON.stringify(utm), 60 * 60 * 24 * 30);
}

type Fbq = (...args: unknown[]) => void;
type Gtag = (...args: unknown[]) => void;
type Ttq = { track: (event: string, params?: Record<string, unknown>, options?: { event_id?: string }) => void };

// Our (Meta standard) event names → TikTok standard events.
const TIKTOK_EVENT: Record<string, string> = {
  ViewContent: "ViewContent",
  AddToCart: "AddToCart",
  Lead: "SubmitForm",
  InitiateCheckout: "InitiateCheckout",
  Purchase: "Purchase", // TikTok renamed CompletePayment → Purchase (2025)
  // Custom (reporting only): a 0 € order paid in full by a gift / creator code. Never a Purchase.
  gift_redeem: "gift_redeem",
};

// Our event names → GA4 recommended ecommerce events.
const GA4_EVENT: Record<string, string> = {
  ViewContent: "view_item",
  AddToCart: "add_to_cart",
  Lead: "generate_lead",
  InitiateCheckout: "begin_checkout",
  Purchase: "purchase",
  // Custom: a free Reyes printable downloaded (/tools/*), params { tool }.
  ToolDownload: "tool_download",
  // Custom funnel steps of /create/<id>/generate: the book starts being painted / its preview is ready.
  generation_start: "generation_start",
  preview_ready: "preview_ready",
  // Custom: the pay button was pressed (before any validation), params { placement, format, consented }.
  pay_click: "pay_click",
  // Custom: that press was stopped by the unticked withdrawal-consent box (the confirm opened).
  pay_blocked_consent: "pay_blocked_consent",
  // Custom: a 0 € order (gift / creator code) completed. Kept out of `purchase` revenue.
  gift_redeem: "gift_redeem",
};

/** Our events that are Meta standard events (fbq "track"); anything else goes through "trackCustom". */
const META_STANDARD = new Set(["ViewContent", "AddToCart", "Lead", "InitiateCheckout", "Purchase"]);
/** Funnel-only events (Vercel Web Analytics + PostHog): never sent to the ad pixels. */
const NOT_FOR_ADS = new Set(["landing_view", "cta_click", "create_step", "photo_uploaded", "preview_end", "preview_end_action"]);

/**
 * Meta-style params → GA4's ecommerce shape (developers.google.com/analytics/devguides/collection/ga4/reference/events):
 * `value` + `currency` pass through, `items` is built from content_ids, and `transaction_id` =
 * the shared event id (deduped with the server purchase). An event with one item and a value
 * gives that item its unit `price`, so `value` = Σ price × quantity as GA4 expects and item
 * revenue is not 0 (same item the Measurement Protocol purchase sends, lib/tracking/ga4-mp.ts).
 */
export function toGa4Params(params: Record<string, unknown> = {}, eventId?: string): Record<string, unknown> {
  const { content_ids, content_name, ...rest } = params;
  delete rest.content_type; // Meta-only
  const ids = Array.isArray(content_ids) ? (content_ids as string[]) : [];
  const unitPrice = ids.length === 1 && typeof rest.value === "number" ? { price: rest.value } : {};
  return {
    ...rest,
    ...(content_name ? { lead_source: content_name } : {}),
    ...(ids.length ? { items: ids.map((id) => ({ item_id: id, item_name: id, ...unitPrice, quantity: 1 })) } : {}),
    ...(eventId ? { transaction_id: eventId } : {}),
  };
}

// A conversion (an event with an id: the order's Purchase on /checkout/success) is reported once
// per page URL. The success page fires it on mount, so a reload, a restored tab or the back button
// would send it again; Meta, TikTok and GA4 dedupe on the id, but only within their own windows,
// and PostHog not at all. Once a consented tool has actually been called, the URL gets a marker
// (history.replaceState: Next keeps it across reloads and in the history entry). Nothing is
// stored on the device, so the cookie policy is unchanged; a copy of the original link opened
// elsewhere still falls back on the platforms' own dedup.
const SENT_PARAM = "ev";
/** Event ids handed to a tool in this page load (in memory only). */
const dispatching = new Set<string>();

function wasSent(eventId: string): boolean {
  return new URLSearchParams(window.location.search).get(SENT_PARAM) === eventId;
}

function markSent(eventId: string) {
  if (wasSent(eventId)) return;
  const url = new URL(window.location.href);
  url.searchParams.set(SENT_PARAM, eventId);
  window.history.replaceState(null, "", url);
}

/** Meta-style params → TikTok's (`contents` instead of `content_ids`). */
function toTikTokParams(params: Record<string, unknown> = {}): Record<string, unknown> {
  const { content_ids, ...rest } = params;
  return Array.isArray(content_ids) ? { ...rest, contents: content_ids.map((id) => ({ content_id: id })) } : rest;
}

/**
 * Browser event for the Meta and TikTok pixels, GA4 and PostHog. No-op without consent (the
 * pixels aren't loaded). `eventId` must match the server event for deduplication.
 * Funnel names also go to Vercel Web Analytics, which is cookieless and so consent-independent
 * (lib/tracking/vercel-analytics.ts).
 */
export function trackEvent(name: string, params?: Record<string, unknown>, eventId?: string) {
  trackFunnel(name, params);
  if (!ADS_TRACKING_ENABLED) return;
  const consent = getConsent();
  const analytics = consentAllows(consent, "analytics");
  const ads = consentAllows(consent, "ads");
  // Conversions (events with an id) go out once per page URL: see wasSent / markSent above.
  // `dispatching` covers the gap until a tool has loaded (an effect that runs twice, a re-mount).
  if (eventId && (wasSent(eventId) || dispatching.has(eventId))) return;
  if (eventId && (analytics || ads)) dispatching.add(eventId);
  const sent = () => {
    if (eventId) markSent(eventId);
  };
  if (POSTHOG_KEY && analytics) {
    capturePosthog(name, params);
    sent();
  }
  if (META_PIXEL_ID && ads && !NOT_FOR_ADS.has(name)) {
    whenLoaded("fbq", (fbq: Fbq) => {
      fbq(META_STANDARD.has(name) ? "track" : "trackCustom", name, params ?? {}, eventId ? { eventID: eventId } : undefined);
      sent();
    });
  }
  const tiktokEvent = TIKTOK_EVENT[name];
  if (TIKTOK_PIXEL_ID && ads && tiktokEvent) {
    whenLoaded("ttq", (ttq: Ttq) => {
      ttq.track(tiktokEvent, toTikTokParams(params), eventId ? { event_id: eventId } : undefined);
      sent();
    });
  }
  const ga4Event = GA4_EVENT[name];
  if (GA4_ID && analytics && ga4Event) {
    whenLoaded("gtag", (gtag: Gtag) => {
      gtag("event", ga4Event, toGa4Params(params, ga4Event === "purchase" ? eventId : undefined));
      sent();
    });
  }
}

// ponytail: the pixel <Script>s run after hydration, so a mount-time event can
// beat them; poll up to ~5 s instead of a queue.
function whenLoaded<T>(global: "fbq" | "ttq" | "gtag", send: (api: T) => void, attempt = 0) {
  const api = (window as unknown as Record<string, T | undefined>)[global];
  if (api) return send(api);
  if (attempt < 20) setTimeout(() => whenLoaded(global, send, attempt + 1), 250);
}

/** Shared by the success page (pixels, GA4 transaction_id) and the Stripe webhook (CAPI, Events API, Measurement Protocol). */
export const purchaseEventId = (checkoutSessionId: string) => `purchase_${checkoutSessionId}`;
/** Same, for a 0 € order (gift_redeem): its own id so it never dedupes against a Purchase. */
export const giftRedeemEventId = (checkoutSessionId: string) => `gift_redeem_${checkoutSessionId}`;

/**
 * The conversion a settled order reports: a 0 € order (100 % gift / creator code) is a
 * `gift_redeem`, never a revenue `Purchase`. A paid gift-voucher sale stays a Purchase.
 */
export function conversionFor(amountTotalCents: number | null | undefined, checkoutSessionId: string): { name: "Purchase" | "gift_redeem"; eventId: string } {
  return (amountTotalCents ?? 0) > 0
    ? { name: "Purchase", eventId: purchaseEventId(checkoutSessionId) }
    : { name: "gift_redeem", eventId: giftRedeemEventId(checkoutSessionId) };
}

"use client";

import { forwardRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { BookMockup, type BackCoverSource, type BookMockupFormat } from "@/components/book-mockup";
import { deName } from "@/lib/creation-flow";
import { CHRISTMAS_DELIVERY_PATH } from "@/lib/shipping";
import {
  PRICING,
  ENABLED_ADDON_IDS,
  SHOW_REPRINT_GUARANTEE,
  STRIPE_CATALOG,
  addonPrice,
  formatPrice,
  type AddonId,
  type BookFormat,
} from "@/lib/pricing";
import { useArrivalPromise, useDeliveryLine, useSecondBookPromo } from "./delivery";
import { Spinner } from "@/components/ui/Spinner";
import { MarketingOptOut } from "./MarketingOptOut";
import { BookAtHomePhotos } from "./BookAtHomePhotos";
import { CODE_PREFIX, REFERRAL_DISCOUNT_CENTS } from "@/lib/promo-codes";
import { BLACK_FRIDAY, blackFridayDiscountCents, blackFridayPriceCents, lowestPrice30Days } from "@/lib/black-friday";
import { useBlackFriday, useBlackFridayEnd, useToday } from "@/components/seasonal/SalePrice";
import { guaranteeCopy } from "@/components/seasonal/guarantee";
import { SECOND_BOOK_PRICE_CENTS } from "@/lib/second-book";

/**
 * false (owner decision 2026-11-17): the PDF is a visible third row, "Empieza por el PDF", with
 * the price of the printed book afterwards. It was a text link from audit P1-7 (the 9,90 € card
 * anchored the hardcover as expensive); the funnel showed 0 phone purchases, so the small first
 * step is being tried. true = text link again (restore the button under the fieldset).
 */
const PDF_AS_LINK = false;
/** Shown under the pay button. Keep in step with the methods switched on in Stripe (Dashboard › Payment methods). */
const PAY_METHODS = ["Bizum", "Apple Pay", "Google Pay", "card", "Klarna"] as const;

const PRINTED_FORMATS = ["hardcover", "softcover"] as const;

const CODE_BUTTON = "font-semibold text-secondary underline decoration-secondary/30 underline-offset-2 hover:text-brand-text";

/** A page of the preview shown as a thumbnail in the panel (index into the viewer's pages). */
export interface InsidePage {
  index: number;
  imageUrl: string;
}

interface PurchasePanelProps {
  childName: string;
  /** Drives the Catalan personal article ("el llibre de la Noa"). */
  childGender?: string;
  title: string;
  coverUrl: string | null;
  /** Board / spine colour from the book palette (getBookColors(...).gradientStart). */
  spineColor: string;
  format: BookFormat;
  /** Called on every explicit choice, also re-choosing the pre-selected format. */
  onChooseFormat: (format: BookFormat) => void;
  addons: Set<AddonId>;
  onToggleAddon: (id: AddonId) => void;
  subtotal: number;
  consent: boolean;
  onConsentChange: (checked: boolean) => void;
  /** "No quiero recibir ofertas…" (LSSI 21.2 opt-out at collection), never pre-ticked. */
  marketingOptOut: boolean;
  onMarketingOptOutChange: (checked: boolean) => void;
  checkingOut: boolean;
  checkoutError: string | null;
  onCheckout: () => void;
  /** Two-column desktop: small mockup beside the headline, without the scale lines. */
  compact?: boolean;
  /** Back cover of the mockup (seen when the reader turns the book round) */
  back?: BackCoverSource;
  /** Slot for dev-only tools (mock-mode unlock), rendered above the CTA. */
  devTools?: React.ReactNode;
  /**
   * Code kept from a /r link (referral or creator), pre-applied at checkout. `replaced` = the
   * buyer chose "¿Tienes otro código?" (no pre-apply: Stripe shows its code field).
   */
  linkCode?: { code: string; replaced: boolean } | null;
  onUseOwnCode?: () => void;
  /**
   * Black Friday (src/lib/black-friday.ts): every buyer can choose "¿Tienes una tarjeta regalo u
   * otro código?" (`ownCode`, nothing pre-applied so Stripe shows its code field), and undo it.
   */
  ownCode?: boolean;
  onCancelOwnCode?: () => void;
  /**
   * The buyer's own Pack Reyes code, when /api/checkout pre-applies it on softcover
   * (GET /api/checkout/promotion): softcover shows 19,90 €, unless `ownCode`.
   */
  packReyesCode?: string | null;
  /** Cover + the illustrated preview scenes, as thumbnails that open that page in the viewer. */
  insidePages?: InsidePage[];
  /** Illustrated scenes still to come (shown as "+N" after the thumbnails). */
  scenesToCome?: number;
  onOpenPage?: (index: number) => void;
}

function mockupFormat(format: BookFormat): BookMockupFormat {
  return format === "digital_pdf" ? "pdf" : format;
}

/**
 * Screen 6 buy panel: what arrives home (their own cover as a printed book that
 * follows the chosen format), compact format radios with price + delivery, the
 * extra copy as one line, one-line consent, CTA and verifiable trust lines.
 * `#checkout-section` is the panel, `#formats` the choice (scroll targets).
 */
const PurchasePanel = forwardRef<HTMLButtonElement, PurchasePanelProps>(function PurchasePanel(
  {
    childName,
    childGender,
    title,
    coverUrl,
    spineColor,
    format,
    onChooseFormat,
    addons,
    onToggleAddon,
    subtotal,
    consent,
    onConsentChange,
    marketingOptOut,
    onMarketingOptOutChange,
    checkingOut,
    checkoutError,
    onCheckout,
    compact = false,
    back,
    devTools,
    linkCode = null,
    onUseOwnCode,
    ownCode = false,
    onCancelOwnCode,
    packReyesCode = null,
    insidePages = [],
    scenesToCome = 0,
    onOpenPage,
  },
  ctaRef,
) {
  const t = useTranslations("crear.purchase");
  const tPreview = useTranslations("crear.preview");
  const tPricing = useTranslations("pricing");
  const tBf = useTranslations("blackFriday");
  const locale = useLocale();
  const blackFriday = useBlackFriday();
  const tGuarantee = useTranslations("guarantee");
  const today = useToday();
  const blackFridayEnd = useBlackFridayEnd();
  const blackFridayEndShort = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : `${locale}-ES`, { timeZone: "UTC", day: "numeric", month: "numeric" }).format(
    new Date(`${BLACK_FRIDAY.to}T00:00:00Z`),
  );
  const price = (cents: number) => formatPrice(cents, locale);
  const names = { name: childName, deName: deName(childName, locale, childGender) };

  const isDigital = format === "digital_pdf";
  const guarantee = !isDigital && today ? guaranteeCopy(today, locale, tGuarantee) : null;
  const delivery = useDeliveryLine(format);
  const promise = useArrivalPromise(format);
  const secondBookPromo = useSecondBookPromo();
  const extraSelected = addons.has("extra_copy");
  // Pack Reyes code pre-applied on softcover (beats every other code there); none while typing their own.
  const packReyes = ownCode ? null : packReyesCode;
  const packReyesSelected = format === "softcover" && !!packReyesCode;
  // What the buyer pays for each format today (Pack Reyes on softcover, else the Black Friday price inside the window).
  const bookPrice = (key: BookFormat) =>
    key === "softcover" && packReyes
      ? SECOND_BOOK_PRICE_CENTS
      : blackFriday
        ? blackFridayPriceCents(PRICING[key].price)
        : PRICING[key].price;
  const gap = bookPrice("hardcover") - bookPrice("softcover");

  const rows: BookFormat[] = PDF_AS_LINK
    ? [...PRINTED_FORMATS, ...(isDigital ? (["digital_pdf"] as const) : [])]
    : [...PRINTED_FORMATS, "digital_pdf"];

  const formatName = (key: BookFormat) => tPricing(`${key}.label`).toLowerCase();

  // The /r link code the checkout pre-applies (a referral code MEA… never covers the PDF).
  const shownLinkCode = linkCode && !(isDigital && linkCode.code.startsWith(CODE_PREFIX)) ? linkCode : null;
  // Same rule as /api/checkout (orderPromoCandidates): a friend's 10 € referral code beats the
  // Black Friday 20 % on printed books; a creator's 10 % never does.
  const linkCodeWins =
    !!shownLinkCode && shownLinkCode.code.startsWith(CODE_PREFIX) && REFERRAL_DISCOUNT_CENTS > blackFridayDiscountCents(PRICING[format].price);
  // "Back" from typing their own code: to the Pack Reyes price on softcover, else to the −20 %.
  const backFromOwnCode = (
    <button type="button" onClick={onCancelOwnCode} className={CODE_BUTTON}>
      {packReyesSelected ? t("packReyesBack", { code: packReyesCode }) : tBf("backToOffer")}
    </button>
  );

  return (
    <div id="checkout-section" className="scroll-mt-[calc(var(--creation-header-h,56px)+12px)]">
      {/* Desktop: headline beside a compact mockup, so the CTA stays above the fold */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_150px] lg:items-center lg:gap-2">
      <div>
        <h2 className="font-display text-[22px] font-bold leading-tight text-secondary">
          {t("headline", names)}
        </h2>
        <p className="mt-1 text-[13px] leading-snug text-create-text-sub lg:text-xs">{t("specs")}</p>
      </div>

      {/* Their own cover, as the chosen format (animates on change) */}
      <div className="relative mx-auto mt-1 w-full max-w-[270px] lg:mt-0 lg:max-w-[340px]">
        <BookMockup
          coverUrl={coverUrl}
          title={title}
          childName={childName}
          subtitle={tPreview("personalizedStory")}
          format={mockupFormat(format)}
          spineColor={spineColor}
          showScale={!compact}
          alt={t("mockupAlt", { ...names, title, format: formatName(format) })}
          rotatable
          rotateLabel={t("rotateMockup")}
          back={back}
        />
        {extraSelected && !isDigital && (
          <span className="absolute right-[6%] top-[10%] rounded-full bg-secondary px-2.5 py-1 text-xs font-bold text-white shadow-md">
            × 2
          </span>
        )}
      </div>
      </div>

      {/* The pages they have already seen, one tap from the viewer (nothing new is generated).
          Mobile only: on desktop the book is right beside the panel. */}
      {insidePages.length > 0 && (
        <div className="mt-3 lg:hidden" data-testid="inside-pages">
          <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-create-text-sub">{t("insideTitle")}</p>
          <ul className="flex gap-2">
            {insidePages.map((p, i) => (
              <li key={p.index} className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => onOpenPage?.(p.index)}
                  data-page={p.index}
                  aria-label={t("insideOpenScene", { n: i + 1 })}
                  className="block aspect-square w-full overflow-hidden rounded-lg bg-create-neutral ring-1 ring-create-neutral transition hover:ring-2 hover:ring-create-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-create-primary"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URLs, already loaded by the viewer */}
                  <img src={p.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
                </button>
              </li>
            ))}
            {scenesToCome > 0 && (
              <li className="min-w-0 flex-1">
                <span className="flex aspect-square w-full flex-col items-center justify-center rounded-lg border-2 border-dashed border-create-neutral text-center leading-tight text-create-text-sub">
                  <span className="text-base font-bold tabular-nums text-create-text-dark">+{scenesToCome}</span>
                  <span className="px-1 text-[10.5px]">{t("insideMore")}</span>
                </span>
              </li>
            )}
          </ul>
        </div>
      )}

      {/* "Llega a tiempo": the season promise for the chosen printed format (most conservative cut-off) */}
      {!isDigital && promise && (
        <div
          data-testid="arrival-promise"
          className={`mt-4 flex items-start gap-2.5 rounded-2xl px-3.5 py-3 text-[13px] leading-snug ${
            promise.late ? "bg-create-neutral/70 text-create-text" : "bg-success/[0.08] text-create-text-dark"
          }`}
        >
          <span
            aria-hidden
            className={`material-symbols-outlined mt-px text-[20px] ${promise.late ? "text-create-text-sub" : "text-success"}`}
            data-icon={promise.late ? "schedule" : "redeem"}
          />
          <span className="min-w-0">
            <span className="block font-bold">{promise.title}</span>
            {delivery && (
              <span className="block" data-testid="delivery-line">
                {delivery} <span className="text-create-text-sub">({t("deliveryEstimate")})</span>
              </span>
            )}
            {promise.detail && (
              <Link href={CHRISTMAS_DELIVERY_PATH} className="text-create-text underline decoration-create-text-sub/40 underline-offset-2 hover:text-brand-text">
                {promise.detail}
              </Link>
            )}
            {promise.late && (
              <button
                type="button"
                onClick={() => onChooseFormat("digital_pdf")}
                className="mt-1 block text-left font-semibold text-secondary underline decoration-secondary/30 underline-offset-2 hover:text-brand-text"
              >
                {t("promiseChoosePdf", { price: price(bookPrice("digital_pdf")) })}
              </button>
            )}
          </span>
        </div>
      )}

      {/* Format choice */}
      <fieldset id="formats" className="mt-4 scroll-mt-[calc(var(--creation-header-h,56px)+12px)]">
        {/* Black Friday label on the legend's own row (no extra height: the desktop CTA stays above the FAQ). */}
        <legend className="mb-2 flex w-full items-center justify-between gap-2 text-xs font-bold uppercase tracking-wide text-create-text-sub">
          {t("formatsLegend")}
          {blackFriday && (
            <span
              data-testid="black-friday"
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 normal-case tracking-normal text-white"
            >
              <span aria-hidden className="material-symbols-outlined text-[14px]" data-icon="sell" />
              {tBf("label")}
              <span className="font-normal text-white/85">· {tBf("untilShort", { date: blackFridayEndShort })}</span>
            </span>
          )}
        </legend>
        <div className="space-y-2">
          {rows.map((key) => {
            const selected = format === key;
            const digital = key === "digital_pdf";
            return (
              <label
                key={key}
                data-testid={`format-${key}`}
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 px-3.5 py-3 transition-colors ${
                  selected
                    ? "border-create-primary bg-create-primary/[0.04]"
                    : digital
                      ? "border-dashed border-line-warm bg-create-bg hover:border-create-primary/40"
                      : "border-create-neutral bg-white hover:border-create-primary/40"
                }`}
              >
                <input
                  type="radio"
                  name="book-format"
                  value={key}
                  checked={selected}
                  onChange={() => onChooseFormat(key)}
                  onClick={() => onChooseFormat(key)}
                  className="mt-1 h-[18px] w-[18px] shrink-0 accent-create-primary"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="font-display text-base font-bold text-create-text-dark">{digital ? t("pdfFirstStep") : tPricing(`${key}.label`)}</span>
                    {key === "softcover" && packReyes ? (
                      <span className="whitespace-nowrap text-base tabular-nums" data-testid="pack-reyes-price">
                        <s className="mr-1.5 text-[13px] text-create-text-sub decoration-1">{price(PRICING[key].price)}</s>
                        <span className="font-bold text-secondary">{price(SECOND_BOOK_PRICE_CENTS)}</span>
                      </span>
                    ) : blackFriday ? (
                      <span className="whitespace-nowrap text-base tabular-nums" data-testid={`sale-${key}`}>
                        <s className="mr-1.5 text-[13px] text-create-text-sub decoration-1">{price(lowestPrice30Days(PRICING[key].price))}</s>
                        <span className="font-bold text-secondary">{price(blackFridayPriceCents(PRICING[key].price))}</span>
                      </span>
                    ) : (
                      <span className="whitespace-nowrap text-base font-bold tabular-nums text-secondary">{price(PRICING[key].price)}</span>
                    )}
                  </span>
                  <span className="mt-0.5 flex items-baseline justify-between gap-3 text-xs leading-snug">
                    <span className="min-w-0 text-create-text-sub">
                      {key === "hardcover" && (
                        <>
                          <span className="font-semibold text-brand-text">{tPreview("bestForGifting")}</span>
                          {" · "}
                          {t("hardcoverGap", { diff: price(gap) })}
                        </>
                      )}
                      {key === "softcover" && t("softcoverNote")}
                      {digital && t("pdfInstant")}
                    </span>
                    <span className="shrink-0 text-create-text-sub">{tPricing("vatIncluded")}</span>
                  </span>
                  {/* Omnibus (RDL 24/2021): the lowest price of the 30 days before the reduction. */}
                  {key === "softcover" && packReyes ? (
                    <span className="mt-0.5 block text-[11px] font-semibold leading-snug text-success" data-testid="pack-reyes-note">
                      {t("packReyesApplied", { code: packReyes })}
                    </span>
                  ) : (
                    blackFriday && (
                      <span className="mt-0.5 block text-[11px] leading-snug text-create-text-sub" data-testid={`lowest30-${key}`}>
                        {tBf("lowest30", { price: price(lowestPrice30Days(PRICING[key].price)) })}
                      </span>
                    )
                  )}
                  {/* True by construction: the pdf_upgrade offer (lib/upsell.ts) sells the first printed copy
                      at these fixed prices (list price minus the PDF), no time limit, whatever sale is on. */}
                  {digital && (
                    <span className="mt-1 block text-xs font-semibold text-success" data-testid="pdf-credit">
                      {t("pdfCredit", { softcover: price(STRIPE_CATALOG.upgrade_softcover.amount), hardcover: price(STRIPE_CATALOG.upgrade_hardcover.amount) })}
                    </span>
                  )}
                  {!digital && (
                    <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-success">
                      <span aria-hidden className="material-symbols-outlined text-[15px]" data-icon="local_shipping" />
                      {t("freeShipping")}
                      <span className="font-normal text-create-text-sub">· {t("pdfIncluded")}</span>
                    </span>
                  )}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Extra copy: one line */}
      {!isDigital &&
        ENABLED_ADDON_IDS.includes("extra_copy") && (
          <label
            data-testid="extra-copy"
            className={`mt-3 flex cursor-pointer items-start gap-3 rounded-2xl border-2 px-3.5 py-2.5 transition-colors ${
              extraSelected ? "border-create-primary bg-create-primary/[0.04]" : "border-dashed border-create-neutral hover:border-create-primary/40"
            }`}
          >
            <input
              type="checkbox"
              checked={extraSelected}
              onChange={() => onToggleAddon("extra_copy")}
              className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-create-primary"
            />
            <span className="text-[13px] leading-snug text-create-text-dark">
              <span className="font-bold">+ {t("extraCopy")}</span>
              {" · "}
              <span className="whitespace-nowrap font-bold tabular-nums">{price(addonPrice("extra_copy", format))}</span>{" "}
              <span className="whitespace-nowrap text-create-text-sub">{tPricing("vatIncluded")}</span>
              <span className="text-create-text-sub"> · {t("extraCopyNote")}</span>
            </span>
          </label>
        )}

      {/* Delivery estimate for today's order + the Pack Reyes line */}
      <div className="mt-4 space-y-1 text-[13px] leading-snug">
        {isDigital ? (
          <p className="flex items-start gap-2 text-create-text">
            <span aria-hidden className="material-symbols-outlined mt-px text-[17px] text-brand-text" data-icon="download" />
            {t("digitalDelivery")}
          </p>
        ) : (
          // Outside the gift season the estimate stands alone (in season it sits in the promise card).
          delivery &&
          !promise && (
            <p className="flex items-start gap-2 font-semibold text-create-text-dark" data-testid="delivery-line">
              <span aria-hidden className="material-symbols-outlined mt-px text-[17px] text-brand-text" data-icon="event_available" />
              <span>
                {delivery} <span className="font-normal text-create-text-sub">({t("deliveryEstimate")})</span>
              </span>
            </p>
          )
        )}
        {!isDigital && secondBookPromo && !(packReyesSelected && packReyes) && (
          <p className="flex items-start gap-2 pt-1 font-semibold text-create-text-dark" data-testid="second-book-promo">
            <span aria-hidden className="material-symbols-outlined mt-px text-[17px] text-brand-text" data-icon="auto_stories" />
            {secondBookPromo}
          </p>
        )}
      </div>

      {devTools}

      {/* Consent (art. 103 c + m LGDCU): never pre-ticked. Unticked at the pay button, the page
          asks for it in a sheet instead of blocking the button. */}
      <label
        id="withdrawal-consent"
        className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-xl bg-create-neutral/60 px-3 py-2.5 text-[12.5px] leading-snug text-create-text scroll-mt-[calc(var(--creation-header-h,56px)+80px)]"
      >
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => onConsentChange(e.target.checked)}
          className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-create-primary"
        />
        <span>{tPricing("withdrawal.label")}</span>
      </label>
      <MarketingOptOut checked={marketingOptOut} onChange={onMarketingOptOutChange} className="mt-2.5" />

      <button
        ref={ctaRef}
        type="button"
        onClick={onCheckout}
        disabled={checkingOut}
        data-testid="checkout-cta"
        className="min-h-12 mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-create-primary px-5 py-4 text-[19px] font-bold leading-tight text-white shadow-lg shadow-create-primary/20 transition-all hover:bg-create-primary-hover active:scale-[0.98] disabled:opacity-60"
      >
        {checkingOut ? (
          <>
            <Spinner className="text-lg" />
            {tPreview("processing")}
          </>
        ) : isDigital ? (
          tPreview("ctaDigital", { ...names, price: price(subtotal) })
        ) : (
          tPreview("ctaPhysical", { ...names, price: price(subtotal) })
        )}
      </button>
      <p className="mt-1.5 text-center text-xs text-create-text-sub">
        {isDigital ? t("ctaNoteDigital") : t("ctaNotePhysical")}
      </p>
      {/* Black Friday: every buyer can switch to typing a code (gift voucher, school code…), since
          the pre-applied 20 % hides Stripe's code field; one code per order, never both. */}
      {blackFriday ? (
        <p className="mt-1 text-center text-xs text-create-text-sub" data-testid="code-note">
          {ownCode ? (
            <>
              {tBf("ownCodeNote")} {backFromOwnCode}
            </>
          ) : packReyesSelected ? (
            /* The Pack Reyes code (shown on the row) is what applies here, not the −20 % or a link code. */
            <button type="button" onClick={onUseOwnCode} className={CODE_BUTTON}>
              {tBf("otherCode")}
            </button>
          ) : (
            <>
              <span className="block">{tBf("panelDetail", { date: blackFridayEnd })}</span>
              {shownLinkCode && (
                <span className="block" data-testid="link-code">
                  {tBf(linkCodeWins ? "linkCodeBetter" : "linkCodeBeaten", { code: shownLinkCode.code })}
                </span>
              )}
              <button type="button" onClick={onUseOwnCode} className={CODE_BUTTON}>
                {tBf("otherCode")}
              </button>
            </>
          )}
        </p>
      ) : packReyesSelected ? (
        /* Pack Reyes runs to 6 Jan, after the Christmas offer: its pre-applied code hides Stripe's code field too. */
        <p className="mt-1 text-center text-xs text-create-text-sub" data-testid="code-note">
          {ownCode ? (
            <>
              {t("ownCodeNote")} {backFromOwnCode}
            </>
          ) : (
            <button type="button" onClick={onUseOwnCode} className={CODE_BUTTON}>
              {t("otherCode")}
            </button>
          )}
        </p>
      ) : (
        /* A referral code (MEA…) never applies to the PDF: don't announce it there. */
        shownLinkCode && (
          <p className="mt-1 text-center text-xs text-create-text-sub" data-testid="link-code">
            {shownLinkCode.replaced ? (
              t("ownCodeNote")
            ) : (
              <>
                {t("linkCodeNote", { code: shownLinkCode.code })}{" "}
                <button type="button" onClick={onUseOwnCode} className={CODE_BUTTON}>
                  {t("otherCode")}
                </button>
              </>
            )}
          </p>
        )
      )}
      {checkoutError && (
        <p className="mt-2 text-center text-xs text-red-700" role="alert">
          {checkoutError}
        </p>
      )}

      {/* On-time guarantee for printed books (owner decision 2026-11-21; terms section 5; dates from
          src/lib/shipping.ts, hidden once no cut-off is open) and the ways to pay, right under the
          button: the two doubts of a phone buyer who does not know the brand. */}
      {guarantee && (
        <div className="mt-3 flex items-start gap-3 rounded-2xl bg-success/[0.08] px-3.5 py-3" data-testid="guarantee">
          <span aria-hidden className="material-symbols-outlined mt-px text-[22px] text-success" data-icon="verified" />
          <span className="min-w-0">
            <span className="block font-display text-[15px] font-bold leading-tight text-create-text-dark">{guarantee.title}</span>
            <span className="mt-0.5 block text-[12.5px] leading-snug text-create-text">{guarantee.promise}</span>
          </span>
        </div>
      )}
      <div className="mt-3" data-testid="pay-methods">
        <p className="text-xs text-create-text-sub">{t("payWith")}</p>
        <ul className="mt-1.5 flex flex-wrap gap-1.5">
          {PAY_METHODS.map((m) => (
            <li key={m} className="rounded-lg border border-create-neutral bg-white px-2.5 py-1 text-xs font-bold text-create-text-dark">
              {m === "card" ? t("payCard") : m}
            </li>
          ))}
        </ul>
      </div>

      {/* Verifiable guarantees only (no ratings, no counts): payment, shipping, reprint, origin */}
      <ul className="mt-4 space-y-2 border-t border-create-neutral pt-4 text-[13px] leading-snug text-create-text">
        <TrustLine icon="lock">
          {t("trustPayment")}
        </TrustLine>
        {!isDigital && <TrustLine icon="local_shipping">{t("deliveryArea")}</TrustLine>}
        {SHOW_REPRINT_GUARANTEE && !isDigital && (
          <TrustLine icon="verified" testId="reprint-guarantee">
            {t("trustReprint")}
          </TrustLine>
        )}
        <TrustLine icon="home_pin">{t("trustMadeIn")}</TrustLine>
      </ul>

      {!isDigital && (
        <BookAtHomePhotos
          cover={{ coverUrl, title, childName, subtitle: tPreview("personalizedStory"), spineColor }}
          className="mt-4 border-t border-create-neutral pt-4"
        />
      )}
    </div>
  );
});

function TrustLine({ icon, children, testId }: { icon: string; children: React.ReactNode; testId?: string }) {
  return (
    <li className="flex items-start gap-2" data-testid={testId}>
      <span aria-hidden className="material-symbols-outlined mt-px text-[17px] text-success" data-icon={icon} />
      <span>{children}</span>
    </li>
  );
}

export default PurchasePanel;

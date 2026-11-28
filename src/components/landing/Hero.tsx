"use client";

import type { FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import LiveCover from "@/components/create/LiveCover";
import { useDeliveryLine } from "@/components/purchase/delivery";
import { buttonClass } from "@/components/ui";
import { PRICING, formatPrice } from "@/lib/pricing";
import { SalePrice } from "@/components/seasonal/SalePrice";
import { MAX_NAME_LENGTH, deName, firstName } from "@/lib/creation-flow";
import { formatChildName } from "@/lib/child-name";
import { createPageHref, currentCarriedParams, handOffHeroName, setHeroName, useHeroName } from "./HeroNameStore";
import { LANDING_EXAMPLE } from "./HowItWorksExample";
import { trackEvent } from "@/lib/tracking/consent";
import { HollySprig, SeasonStar } from "@/components/seasonal/HollySprig";
import GuaranteeLine from "@/components/seasonal/GuaranteeLine";

/** Material Symbols glyph with a fixed box, so the late icon font never shifts the text. */
function Icon({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={`material-symbols-outlined inline-block w-5 shrink-0 overflow-hidden text-center text-[18px] leading-5 ${className}`}
      data-icon={name}
    />
  );
}

/**
 * Landing hero: the child is the protagonist. The cover is a real example book (Noa's painted
 * front, printed-cover layout); the parent types the name, the title updates on every keystroke,
 * and the CTA opens /create with the name already filled in (handed over in memory, see HeroNameStore).
 */
/**
 * `season`: gift season (1 Nov – 5 Jan, server date) and which night it is for. Then the hero turns
 * into the pine "snow" band: Christmas title line, the Christmas (later Reyes) example cover and a
 * holly sprig. CHRISTMAS 2026: the season branch goes in January 2027 with the rest of the layer.
 */
export default function Hero({ season = null }: { season?: "christmas" | "reyes" | null }) {
  const t = useTranslations("hero");
  const tPricing = useTranslations("pricing");
  const tPurchase = useTranslations("crear.purchase");
  const tData = useTranslations("data");
  const locale = useLocale();
  const router = useRouter();
  const name = useHeroName();
  const delivery = useDeliveryLine("softcover");

  const priceFrom = formatPrice(PRICING.softcover.price, locale);
  const first = firstName(formatChildName(name));
  const ctaLabel = first ? t("ctaWithName", { deName: deName(first, locale) }) : t("cta");
  // Until a name is typed the cover is the example child's own book ("La aventura de Noa").
  const typed = name.trim().length > 0;
  // Season = light text on the pine band; off-season = the usual ink on paper.
  const tone = season
    ? {
        kicker: "text-gold",
        title: "text-paper",
        hl: "text-[#F4A26B]",
        body: "text-white/85",
        soft: "text-white/90",
        muted: "text-white/75",
        ok: "text-[#A8E0BC]",
        price: "text-paper",
        icon: "text-[#F4A26B]",
        line: "border-white/20",
        link: "text-white decoration-white/40 hover:decoration-white focus-visible:outline-white",
      }
    : {
        kicker: "text-brand-text",
        title: "text-ink",
        hl: "text-brand",
        body: "text-ink-muted",
        soft: "text-ink-soft",
        muted: "text-ink-muted",
        ok: "text-success",
        price: "text-brand-deep",
        icon: "text-brand",
        line: "border-line",
        link: "text-ink-soft decoration-brand/30 hover:text-brand-text focus-visible:outline-brand",
      };
  const seasonCover = season ? `/images/templates/${season}.jpg` : null;

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    // Without JS the form still works: GET /{locale}/create?name=… (same prefill).
    e.preventDefault();
    trackEvent("cta_click", { placement: "hero" });
    const formatted = formatChildName(name);
    setHeroName(formatted);
    handOffHeroName(formatted);
    router.push(createPageHref(currentCarriedParams()));
  }

  return (
    <section
      aria-labelledby="hero-title"
      // Clears the fixed navbar. Fallbacks = its real height before hydration measures it
      // (h-14 / lg:h-16 + 1px border), so the hero does not jump (CLS).
      className={`relative overflow-hidden ${season ? "season-snow" : "bg-paper"} px-4 pt-[calc(var(--landing-nav-h,57px)+1.25rem)] pb-14 sm:px-6 sm:pb-20 lg:pt-[calc(var(--landing-nav-h,65px)+1.25rem)] lg:pb-28`}
    >
      <div className="mx-auto grid max-w-[1200px] grid-cols-1 lg:grid-cols-[minmax(0,1fr)_440px] lg:grid-rows-[auto_auto] lg:gap-x-20 lg:pt-14 xl:grid-cols-[minmax(0,1fr)_480px]">
        {/* Copy */}
        <div className="mx-auto max-w-xl text-center text-balance lg:col-start-1 lg:row-start-1 lg:mx-0 lg:max-w-none lg:self-end lg:text-left">
          {/* The H1 carries the head term ("Cuento personalizado para niños", the eyebrow line) and the
              brand promise as one heading; the eyebrow keeps its kicker style. */}
          <h1 id="hero-title" className={`font-display font-bold ${tone.title}`}>
            <span className={`mb-2 block font-sans text-xs font-bold uppercase tracking-wide ${tone.kicker} sm:mb-3`}>
              {t("eyebrow")}
            </span>
            <span className="block text-[32px] leading-[1.08] min-[380px]:text-[34px] sm:text-5xl lg:text-[60px] xl:text-[64px]">
              {t.rich(season ? "titleSeason" : "title", { hl: (chunks) => <span className={tone.hl}>{chunks}</span> })}
            </span>
          </h1>
          <p className={`mx-auto mt-3 max-w-[34rem] text-[15px] font-medium leading-relaxed ${tone.body} sm:mt-4 sm:text-lg lg:mx-0`}>
            {t("subtitle")}
          </p>
        </div>

        {/* Live cover: the one priority image of the page. Phones: sized so the price line
            under the CTA still fits the first screen (iPhone 14 Safari, 390 × 664 visible). */}
        <div className="relative mx-auto mt-4 w-[min(44vw,176px)] sm:mt-8 sm:w-[280px] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:w-full lg:self-center">
          <div
            aria-hidden
            className={`absolute left-1/2 top-1/2 -z-0 hidden aspect-square w-[118%] -translate-x-1/2 -translate-y-1/2 rounded-full ${season ? "bg-white/[0.06]" : "bg-brand/[0.06]"} sm:block`}
          />
          <div className="relative">
            {/* Page block peeking out under the board: reads as a real book, not a flat card */}
            <div
              aria-hidden
              className="absolute inset-0 translate-x-[3%] translate-y-[2.2%] rounded-[4px_14px_14px_4px] bg-surface shadow-book ring-1 ring-line-warm"
            />
            <LiveCover
              name={typed ? name : LANDING_EXAMPLE.childName}
              gender={typed ? undefined : LANDING_EXAMPLE.gender}
              templateId={null}
              imageUrl={seasonCover ?? LANDING_EXAMPLE.coverSrc}
              titleAt="top"
              alt={t("coverAlt")}
              priority
              // Phones: the cover is ~172 CSS px wide, but a true 44vw hint makes 3x screens fetch the
              // 640w file (~95 KB) for the LCP image. 128px picks the 384w one (~37 KB), still > 2x sharp.
              sizes="(min-width: 1280px) 480px, (min-width: 1024px) 440px, (min-width: 640px) 280px, 128px"
            />
            {season && (
              <>
                <HollySprig className="pointer-events-none absolute -right-[9%] -top-[10%] w-[34%] drop-shadow-sm" />
                <SeasonStar className="pointer-events-none absolute -left-[9%] top-[18%] hidden w-[6%] sm:block" />
                <SeasonStar className="pointer-events-none absolute -right-[7%] bottom-[22%] hidden w-[4.5%] sm:block" />
              </>
            )}
          </div>
          <p className={`mt-5 hidden text-center text-xs font-medium ${tone.muted} lg:block`}>
            {first
              ? t("coverCaptionWithName", { name: first })
              : season
                ? t("coverCaptionSeason", { title: tData(`templates.${season}.title`) })
                : t("coverCaptionExample", { name: LANDING_EXAMPLE.childName, age: LANDING_EXAMPLE.age })}
          </p>
        </div>

        {/* Name → CTA */}
        <div className="mx-auto mt-4 w-full max-w-xl sm:mt-8 lg:col-start-1 lg:row-start-2 lg:mx-0 lg:mt-9 lg:self-start">
          <form action={`/${locale}/create`} method="get" onSubmit={onSubmit} noValidate>
            <label
              htmlFor="hero-name"
              className={`block text-center font-display text-lg font-semibold ${tone.title} lg:text-left lg:text-xl`}
            >
              {t("nameLabel")}
            </label>
            <div className="mt-2 flex flex-col gap-2.5 sm:flex-row sm:gap-3 lg:flex-col xl:flex-row">
              <input
                id="hero-name"
                name="name"
                type="text"
                value={name}
                onChange={(e) => setHeroName(e.target.value)}
                onBlur={(e) => {
                  const formatted = formatChildName(e.target.value);
                  if (formatted !== e.target.value) setHeroName(formatted);
                }}
                placeholder={t("namePlaceholder")}
                maxLength={MAX_NAME_LENGTH}
                autoComplete="off"
                autoCapitalize="words"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="go"
                className="h-14 w-full min-w-0 rounded-2xl border-2 border-line bg-surface px-5 font-display text-xl font-semibold text-ink outline-none transition-colors placeholder:font-normal placeholder:text-ink-muted/60 focus:border-brand sm:h-16 sm:flex-1 sm:text-2xl lg:flex-none xl:flex-1"
              />
              <button
                id="hero-cta"
                type="submit"
                className={buttonClass({
                  block: true,
                  // lg: the copy column is narrow (cover beside it), so input and button stack again.
                  className: "min-h-14 sm:min-h-16 sm:w-auto sm:max-w-[60%] sm:shrink-0 sm:px-8 lg:w-full lg:max-w-none xl:w-auto xl:max-w-[60%]",
                })}
              >
                <span className="min-w-0 break-words">{ctaLabel}</span>
                <span
                  aria-hidden
                  className="material-symbols-outlined inline-block w-5 shrink-0 overflow-hidden text-xl leading-5 transition-transform group-hover:translate-x-1"
                  data-icon="arrow_forward"
                />
              </button>
            </div>
          </form>

          {/* The free preview promise, right under the CTA: the answer to "do I pay blind?". */}
          <p className={`mt-2.5 text-balance text-center text-[13px] font-semibold leading-5 ${tone.soft} min-[380px]:text-sm lg:text-left`}>
            <Icon name="visibility" className={`mr-1.5 align-[-4px] ${tone.icon}`} />
            {t("trustPreview")}
          </p>

          <div className="mt-1 flex flex-col items-center gap-1 text-sm lg:items-start">
            <p className={tone.soft}>
              <span className={`tabular-nums ${tone.price}`}>
                <SalePrice listCents={PRICING.softcover.price}>
                  <span className="font-bold">{t("priceFrom", { price: priceFrom })}</span>
                </SalePrice>
              </span>
              <span> · {tPricing("vatIncluded")}</span>
              <span> · {t("freeShipping")}</span>
            </p>
            <GuaranteeLine className={`text-balance text-center text-[13px] font-semibold leading-5 ${tone.ok} min-[380px]:text-sm lg:text-left`} />
            {/* Reserved box: the date needs the browser's clock (appears after hydration). Phones
                reserve two lines, since long months ("noviembre") wrap there; icon stays inline. */}
            <p className={`flex min-h-10 items-center text-balance text-center text-[13px] leading-5 ${tone.muted} min-[380px]:text-sm sm:min-h-6 lg:text-left`}>
              {delivery && (
                <span>
                  <Icon name="local_shipping" className={`mr-1.5 align-[-4px] ${tone.ok}`} />
                  {delivery} <span className="whitespace-nowrap">· {tPurchase("deliveryEstimate")}</span>
                </span>
              )}
            </p>
          </div>

          <ul className={`mt-7 flex flex-col items-center gap-2.5 border-t ${tone.line} pt-6 text-sm ${tone.soft} sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-6 lg:justify-start`}>
            <li className="flex items-center gap-2">
              <Icon name="check_circle" className={tone.icon} />
              {t("trustFormats")}
            </li>
            <li>
              <Link
                href="/examples"
                className={`inline-flex min-h-11 items-center gap-1 font-semibold underline underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 sm:min-h-0 ${tone.link}`}
              >
                {t("sampleCta")}
                <Icon name="arrow_forward" />
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

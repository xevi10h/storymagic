import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Heading, buttonClass, cx } from "@/components/ui";
import { getTemplateConfig } from "@/lib/create-store";
import { PRICING, formatPrice } from "@/lib/pricing";
import { dayMonth } from "@/lib/product-facts";
import { earliestPrintedCutoff, spainToday } from "@/lib/shipping";
import { SalePrice } from "@/components/seasonal/SalePrice";
import { kicker } from "./MarketingHeader";

/** STORY_TEMPLATES id of the seasonal Reyes world ("Paje Real por una Noche"). */
export const REYES_TEMPLATE_ID = "reyes";

const PRINTED_FORMATS = ["hardcover", "softcover"] as const;

/**
 * A seasonal edition (Reyes, Papá Noel, Tió) as a product on its gift page: the story, who it
 * is for, until when it can be ordered and the price of each printed format (VAT included).
 * Every fact comes from the catalogue (STORY_TEMPLATES, PRICING); the copy is
 * `seo.gifts.<gift>.<copyKey>`. The caller renders it only while the world is on sale
 * (isTemplateAvailable), so it disappears by itself the day after `availableUntil`.
 * It is also the landing page of the edition's items in the Merchant feed (lib/merchant-feed.ts,
 * SEASONAL_FEED_WORLDS): keep the story title and both printed prices visible here.
 */
export default async function SeasonalEdition({
  locale,
  templateId,
  gift,
  copyKey = "edition",
  tinted = false,
}: {
  locale: string;
  templateId: string;
  gift: string;
  copyKey?: string;
  /** White band with the art on the right, to alternate with a paper edition on the same page. */
  tinted?: boolean;
}) {
  const template = getTemplateConfig(templateId);
  if (!template) return null;
  const t = await getTranslations({ locale, namespace: `seo.gifts.${gift}.${copyKey}` });
  const td = await getTranslations({ locale, namespace: "data" });
  const tp = await getTranslations({ locale, namespace: "pricing" });
  const th = await getTranslations({ locale, namespace: "hero" });

  const title = td(`templates.${templateId}.title`);
  // The date a parent needs is the printed delivery cut-off for the edition's night (Reyes → 5 Jan,
  // Papá Noel / Tió → Nochebuena), not the last day the world can be ordered (availableUntil, 6 Jan,
  // which only the PDF reaches). Same conservative cut-off as the on-time guarantee. Once it has
  // passed, only the PDF line remains (ISR revalidates hourly).
  const today = spainToday();
  const cutoff = earliestPrintedCutoff(today, templateId === REYES_TEMPLATE_ID ? "reyes" : "christmas");
  const deadline = today <= cutoff ? t("until", { date: dayMonth(cutoff, locale) }) : th("editionPdfOnTime");

  return (
    <section
      id={`${templateId}-edition`}
      aria-labelledby={`${templateId}-edition-title`}
      className={cx("border-t border-line px-4 py-16 sm:px-6 sm:py-24", tinted ? "bg-surface" : "bg-paper")}
    >
      <div
        className={cx(
          "mx-auto grid max-w-[1200px] items-center gap-8 md:gap-12 lg:gap-16",
          tinted ? "md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]" : "md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]",
        )}
      >
        <div
          className={cx(
            "relative mx-auto aspect-square w-full max-w-[300px] overflow-hidden rounded-2xl border-2 border-line bg-line md:max-w-none",
            tinted && "md:order-last",
          )}
        >
          <Image src={template.image} alt={t("imageAlt", { title })} fill sizes="(max-width: 768px) 300px, 480px" className="object-cover" />
          <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-ink-soft shadow-sm tabular-nums">
            {td("ageRange", { min: template.ageMin, max: template.ageMax })}
          </span>
        </div>

        <div>
          <p className={kicker}>{t("kicker")}</p>
          <Heading id={`${templateId}-edition-title`} as="h2" size="page" className="mt-2 text-balance">
            {t("heading", { title })}
          </Heading>
          <p className="mt-4 max-w-prose text-base leading-relaxed text-ink-body sm:text-lg sm:leading-[1.75]">{t("text")}</p>

          <dl className="mt-6 grid max-w-md grid-cols-2 gap-3">
            {PRINTED_FORMATS.map((format) => (
              <div key={format} className="rounded-2xl border-2 border-line bg-surface px-4 py-3">
                <dt className="text-sm font-semibold text-ink-soft">{tp(`${format}.label`)}</dt>
                <dd className="mt-0.5">
                  <span className="font-display text-xl tabular-nums text-brand-deep">
                    <SalePrice listCents={PRICING[format].price} variant="price">
                      <span className="font-bold">{formatPrice(PRICING[format].price, locale)}</span>
                    </SalePrice>
                  </span>
                  <span className="block text-xs text-ink-muted">{tp("vatIncluded")}</span>
                </dd>
              </div>
            ))}
          </dl>

          <ul className="mt-5 flex flex-col gap-2 text-sm text-ink-soft">
            {[deadline, th("freeShipping"), th("trustPreview")].map((line) => (
              <li key={line} className="flex items-start gap-2">
                <span aria-hidden className="material-symbols-outlined !text-xl shrink-0 text-brand" data-icon="check_circle" />
                {line}
              </li>
            ))}
          </ul>

          <Link
            href={`/create?template=${templateId}&from=seo`}
            className={cx(buttonClass({ className: "mt-7 min-h-14 w-full sm:w-auto sm:px-8" }))}
          >
            {t("cta")}
            <span aria-hidden className="material-symbols-outlined text-xl transition-transform group-hover:translate-x-1" data-icon="arrow_forward" />
          </Link>
        </div>
      </div>
    </section>
  );
}

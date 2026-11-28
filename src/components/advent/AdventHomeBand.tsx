import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buttonClass } from "@/components/ui";
import { spainToday } from "@/lib/shipping";
import { ADVENT_ANNOUNCE_FROM, ADVENT_END, ADVENT_PATH, isAdventLocale, openDoorCount } from "@/lib/advent/calendar";
import { ADVENT_DOORS } from "@/lib/advent/stories";

/** Doors drawn in the band (two rows of six): enough to read as a calendar, light on images. */
const BAND_DOORS = 12;

/**
 * ── CHRISTMAS 2026: home band for the free Advent calendar (es + ca) ─────────────────────
 * Shown from the announce date to the 23rd (the last email goes out on the morning of the 24th,
 * so sign-ups close then). It only links to /advent: the sign-up there carries the consent text,
 * consent version and double opt-in, so they live in one place. Remove in January 2027 with the
 * rest of the Christmas layer (src/app/[locale]/page.tsx line + `advent.homeBand` messages).
 */
export default async function AdventHomeBand({ locale, today = spainToday() }: { locale: string; today?: string }) {
  if (!isAdventLocale(locale) || today < ADVENT_ANNOUNCE_FROM || today >= ADVENT_END) return null;

  const t = await getTranslations({ locale, namespace: "advent" });
  const open = openDoorCount(today);
  // From the 13th the band shows doors 13-24, so today's door is always in view.
  const first = open > BAND_DOORS ? BAND_DOORS : 0;

  return (
    <section aria-labelledby="advent-band-title" className="bg-paper px-4 py-14 sm:px-6 sm:py-20">
      <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="text-center lg:text-left">
          <p className="text-xs font-bold uppercase tracking-[0.08em] text-season sm:text-[13px]">{t("eyebrow")}</p>
          <h2 id="advent-band-title" className="mt-3 text-balance font-display text-[30px] font-bold leading-[1.08] text-ink sm:text-[40px] lg:text-[48px]">
            {t("h1")}
          </h2>
          <p className="mx-auto mt-4 max-w-[34rem] text-base leading-relaxed text-ink-body sm:text-lg lg:mx-0">
            {open > 0 ? t("homeBand.during", { n: open }) : t("homeBand.before")}
          </p>
          <Link href={ADVENT_PATH} className={buttonClass({ className: "mt-6 min-h-14 sm:px-8" })}>
            {t("homeBand.cta")}
            <span aria-hidden className="material-symbols-outlined text-xl transition-transform group-hover:translate-x-1" data-icon="arrow_forward" />
          </Link>
        </div>

        <ol aria-label={t("homeBand.doorsAlt")} className="grid grid-cols-6 gap-2 sm:gap-2.5">
          {ADVENT_DOORS.slice(first, first + BAND_DOORS).map((d, i) => {
            const n = first + i + 1;
            const isOpen = n <= open;
            // Before the 1st, door 1 is the one marked: it opens first.
            const isToday = open ? n === open : n === 1;
            return (
              <li
                key={n}
                className={`relative flex aspect-square items-center justify-center overflow-hidden rounded-xl ${
                  isToday ? "ring-[3px] ring-brand" : ""} ${isOpen ? "" : "bg-season"
                }`}
              >
                {isOpen && <Image src={d.art} alt="" fill sizes="(min-width: 1024px) 90px, 15vw" className="object-cover" />}
                <span
                  className={`relative font-display text-lg font-bold sm:text-2xl ${
                    isOpen ? "flex h-8 min-w-8 items-center justify-center rounded-full bg-paper px-1.5 text-ink sm:h-9 sm:min-w-9" : "text-gold"
                  }`}
                >
                  {n}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { setRequestLocale } from "next-intl/server";
import { hreflangAlternates } from "@/lib/seo-index";
import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import HowItWorks from "@/components/landing/HowItWorks";
import Moments from "@/components/landing/Moments";
import BookCollection from "@/components/landing/BookCollection";
import QualitySection from "@/components/landing/QualitySection";
import UniqueEdition from "@/components/landing/UniqueEdition";
import AdventurePack from "@/components/landing/AdventurePack";
import FaqSection from "@/components/landing/FaqSection";
import WhatIsSection from "@/components/landing/WhatIsSection";
import FinalCta from "@/components/landing/FinalCta";
import Footer from "@/components/landing/Footer";
import MobileStickyCta from "@/components/landing/MobileStickyCta";
import WaitlistPage from "@/components/waitlist/WaitlistPage";
import { OrganizationJsonLd, ProductJsonLd } from "@/components/seo/JsonLd";
import DevResetCreateState from "@/components/dev/DevResetCreateState";
import CustomerReviews from "@/components/reviews/CustomerReviews";
// Christmas / Reyes 2026 block: remove this import and its line below in January 2027.
import HomeSeasonBlock from "@/components/seasonal/HomeSeasonBlock";
import AdventHomeBand from "@/components/advent/AdventHomeBand";
import { ADDON_ENABLED } from "@/lib/pricing";
import { parseDateOverride, SEASON_NOW_HEADER, seasonBanner, spainToday } from "@/lib/shipping";
import { getReviewSummary } from "@/lib/reviews/published";
import { SITE_URL } from "@/lib/product-facts";

// The FAQ quotes this season's Christmas/Reyes order cut-offs (depend on "today"):
// re-render at most hourly, like /christmas-delivery.
export const revalidate = 3600;

type Props = {
  params: Promise<{ locale: string }>;
};

/** Canonical + hreflang of the home (title, description and OG come from the locale layout). */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const languages = hreflangAlternates(SITE_URL, "");
  return { alternates: { canonical: `${SITE_URL}/${locale}`, languages } };
}

export default async function Home({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  // Waitlist mode: show waitlist unless user has access cookie
  const isWaitlistMode = process.env.WAITLIST_MODE === "true";
  if (isWaitlistMode) {
    const cookieStore = await cookies();
    const hasAccess =
      cookieStore.get("meapica_access")?.value ===
      process.env.WAITLIST_ACCESS_CODE;

    if (!hasAccess) {
      return <WaitlistPage />;
    }
  }

  // Real published reviews: shown on the page AND in the Product markup (same data).
  const reviews = await getReviewSummary();

  // CHRISTMAS 2026: render date (dev: the "?now=" override, like /advent; prod stays static/ISR).
  let today = spainToday();
  if (process.env.NODE_ENV !== "production") today = parseDateOverride((await headers()).get(SEASON_NOW_HEADER)) ?? today;
  const season = seasonBanner(today)?.occasion ?? null;

  return (
    <>
      <DevResetCreateState />
      <OrganizationJsonLd locale={locale} />
      <ProductJsonLd locale={locale} reviews={reviews} blackFriday />
      <Navbar />
      <main>
        {/* Conversion order: promise → how → what the gift really is → pick a story → proof it is theirs →
            the physical book → what a personalised story is (the head term, server-rendered) →
            objections (FAQ) → close with their name. */}
        {/* CHRISTMAS 2026: pine hero + Christmas/Reyes cover while the season banner runs (revalidate
            hourly); in season the Christmas stories and the Advent calendar come before "how it works". */}
        <Hero season={season} />
        {season && <HomeSeasonBlock locale={locale} />}
        {season && <AdventHomeBand locale={locale} today={today} />}
        <HowItWorks />
        <Moments />
        <BookCollection />
        <UniqueEdition />
        <QualitySection />
        {ADDON_ENABLED.adventure_pack && <AdventurePack />}
        <CustomerReviews locale={locale} summary={reviews} />
        <WhatIsSection locale={locale} />
        <FaqSection />
        <FinalCta />
      </main>
      <Footer />
      <MobileStickyCta />
    </>
  );
}

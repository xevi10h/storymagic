"use client";

import { useEffect, useState, useCallback, useRef, useSyncExternalStore } from "react";
import { useParams } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import {
  PRICING,
  DEFAULT_BOOK_FORMAT,
  TOTAL_SCENE_COUNT,
  addonPrice,
  formatPrice,
  type BookFormat,
  type AddonId,
} from "@/lib/pricing";
import { useAuth } from "@/hooks/useAuth";
import CreationHeader from "@/components/create/CreationHeader";
import BookRevealOverlay from "@/components/create/BookRevealOverlay";
import BookEditSheets, { type EditPanel } from "@/components/create/BookEditSheets";
import PurchasePanel, { type InsidePage } from "@/components/purchase/PurchasePanel";
import Sheet from "@/components/create/Sheet";
import PreviewFaq from "@/components/purchase/PreviewFaq";
import { withTeaserEnd } from "@/lib/preview-teaser";
import { getBookColors } from "@/lib/template-colors";
import SendPreviewEmail from "@/components/create/SendPreviewEmail";
import PreviewFeedback from "@/components/create/PreviewFeedback";
import { clearStoredDraft, patchStoredDraft, readStoredDraft } from "@/lib/creation-flow";
import BookViewerSwitch from "@/components/book-viewer/BookViewerSwitch";
import { spreadCount, spreadIndexOf, spreadStart } from "@/components/book-viewer/spreads";
import ErrorBoundary from "@/components/ErrorBoundary";
import type { GeneratedStory } from "@/lib/ai/story-generator";
import { PREVIEW_CLEAR_SCENES, buildBookPages, chaptersToPaint, toPreviewPages } from "@/lib/book-pages";
import SharePreviewButton from "@/components/share/SharePreviewButton";
import ShareWhatsApp from "@/components/share/ShareWhatsApp";
import { BrandLoader } from "@/components/ui/BrandLoader";
import { Spinner } from "@/components/ui/Spinner";
import { OfferCallout, ReorderSheet } from "@/components/dashboard/OrdersTab";
import type { StoryUpsell } from "@/lib/upsell";
import { trackEvent } from "@/lib/tracking/consent";
import { normalizeCode, REFERRAL_COOKIE } from "@/lib/promo-codes";
import { blackFridayPriceCents } from "@/lib/black-friday";
import { SECOND_BOOK_PRICE_CENTS } from "@/lib/second-book";
import { SalePrice, useBlackFriday } from "@/components/seasonal/SalePrice";

// ── Types ──────────────────────────────────────────────────────────────────

/** Which pay button was pressed: the panel's CTA or the mobile sticky bar. */
type PayPlacement = "main" | "sticky";

interface StoryData {
  id: string;
  status: string;
  character_id: string;
  template_id: string;
  title: string | null;
  cover_image_url: string | null;
  character_portrait_url: string | null;
  generated_text: GeneratedStory;
  dedication_text: string | null;
  sender_name: string | null;
  characters: {
    name: string;
    age: number;
    gender: string;
    hair_color: string | null;
    skin_tone: string | null;
    eye_color: string | null;
    hairstyle: string | null;
    city: string | null;
    interests: string[] | null;
    favorite_color: string | null;
    favorite_companion: string | null;
    future_dream: string | null;
    avatar_url: string | null;
  };
  story_illustrations: {
    scene_number: number;
    image_url: string | null;
    status: string;
  }[];
}

/** Two-column preview + buy panel from Tailwind's lg breakpoint. */
function useIsWide(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia("(min-width: 1024px)");
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(min-width: 1024px)").matches,
    () => false,
  );
}

// In preview mode: the first N scenes, then the chapters still to paint (lib/book-pages toPreviewPages)

// ── Page Component ─────────────────────────────────────────────────────────

export default function PreviewPage() {
  const t = useTranslations("crear.preview");
  const tPricing = useTranslations("pricing");
  const tDash = useTranslations("dashboard");
  const tPurchase = useTranslations("crear.purchase");
  const locale = useLocale();
  const price = useCallback((cents: number) => formatPrice(cents, locale), [locale]);
  // Book line price today: the Black Friday price inside the window (src/lib/black-friday.ts).
  const blackFriday = useBlackFriday();
  // The buyer's own Pack Reyes code when /api/checkout would pre-apply it on softcover (19,90 €).
  const [packReyesCode, setPackReyesCode] = useState<string | null>(null);
  const bookPrice = useCallback(
    (f: BookFormat) =>
      f === "softcover" && packReyesCode
        ? SECOND_BOOK_PRICE_CENTS
        : blackFriday
          ? blackFridayPriceCents(PRICING[f].price)
          : PRICING[f].price,
    [blackFriday, packReyesCode],
  );
  const { storyId } = useParams<{ storyId: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const needsAccount = !user || user.is_anonymous === true;

  const [story, setStory] = useState<StoryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // 401/404: the story exists for another session (guest in another browser / other account).
  const [notAccessible, setNotAccessible] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);

  // One-shot "book is born" reveal — flagged by /generate right before redirect
  const [showReveal, setShowReveal] = useState(false);
  useEffect(() => {
    try {
      if (sessionStorage.getItem("meapica_fresh_book") === storyId) {
        sessionStorage.removeItem("meapica_fresh_book");
        setShowReveal(true);
      }
    } catch {
      // storage unavailable — skip the reveal
    }
  }, [storyId]);

  // Checkout state
  const [format, setFormat] = useState<BookFormat>(DEFAULT_BOOK_FORMAT);
  const [addons, setAddons] = useState<Set<AddonId>>(new Set());
  const [checkingOut, setCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  // The sticky bar only pays once the parent has picked a format themselves
  // (the pre-selected format does not count); until then it shows the formats.
  const [formatChosen, setFormatChosen] = useState(false);
  // Express consent to lose the withdrawal right (art. 103 c + m LGDCU): never pre-ticked.
  const [withdrawalConsent, setWithdrawalConsent] = useState(false);
  // LSSI 21.2 opt-out at collection: unticked by default.
  const [marketingOptOut, setMarketingOptOut] = useState(false);
  // Code kept from a /r link (pre-applied by /api/checkout) and "¿Tienes otro código?".
  const [linkCode, setLinkCode] = useState<{ code: string; replaced: boolean } | null>(null);
  // "¿Tienes otro código?": nothing pre-applied, Stripe shows its code field (link code or Black Friday).
  const [ownCode, setOwnCode] = useState(false);
  useEffect(() => {
    const raw = document.cookie.split(/;\s*/).find((c) => c.startsWith(`${REFERRAL_COOKIE}=`))?.slice(REFERRAL_COOKIE.length + 1);
    const code = normalizeCode(raw ? decodeURIComponent(raw) : undefined);
    if (code) setLinkCode({ code, replaced: false });
  }, []);
  // Pay pressed with the withdrawal box unticked: the sheet asks for it (which button opened it).
  const [consentPrompt, setConsentPrompt] = useState<PayPlacement | null>(null);
  /** A pay button was pressed this visit: the "¿Qué te frena?" question no longer applies. */
  const [payClicked, setPayClicked] = useState(false);
  const [editPanel, setEditPanel] = useState<EditPanel | null>(null);
  const isWide = useIsWide();
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [previewOutdated, setPreviewOutdated] = useState(false);

  // Dev bypass: instant unlock without checkout (MOCK_MODE only)
  const [bypassingUnlock, setBypassingUnlock] = useState(false);
  const isMockMode = process.env.NEXT_PUBLIC_MOCK_MODE === "true";

  // Previews made by the removed image engines have no frozen image plan and can't be fulfilled.
  const isOutdatedPreview =
    story?.status === "preview" && (previewOutdated || !(story.generated_text as { imagePlan?: unknown }).imagePlan);
  const isPreviewMode = story?.status === "preview";
  const isFullyReady = story?.status === "ready" || story?.status === "ordered";

  // Pack Reyes price on the order screen (401 → none): asked again when the buyer signs in (guest → account).
  useEffect(() => {
    if (!isPreviewMode) return;
    let cancelled = false;
    fetch("/api/checkout/promotion")
      .then((res) => (res.ok ? (res.json() as Promise<{ packReyes?: string | null }>) : null))
      .then((data) => {
        if (!cancelled) setPackReyesCode(data?.packReyes ?? null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isPreviewMode, user?.id, user?.email]);

  // Post-purchase offer on the owner's finished book (PDF → printed, or an extra
  // copy within 60 days). Decided server-side; /api/checkout re-checks it.
  const [offer, setOffer] = useState<StoryUpsell | null>(null);
  const [offerSheetOpen, setOfferSheetOpen] = useState(false);
  useEffect(() => {
    if (!isFullyReady) return;
    let cancelled = false;
    fetch(`/api/stories/${storyId}/offer`)
      .then((res) => (res.ok ? (res.json() as Promise<{ offer?: StoryUpsell | null }>) : null))
      .then((data) => {
        if (!cancelled) setOffer(data?.offer ?? null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isFullyReady, storyId]);

  // Fetch story data
  useEffect(() => {
    async function fetchStory() {
      try {
        const res = await fetch(`/api/stories/${storyId}`);
        if (res.status === 401 || res.status === 404) {
          setNotAccessible(true);
          return;
        }
        if (!res.ok) {
          throw new Error(`story_fetch_${res.status}`);
        }
        const data = await res.json();
        // Redirect to generation page if not yet generated
        if (data.status === "draft" || data.status === "generating") {
          router.replace(`/create/${storyId}/generate`);
          return;
        }
        setStory(data);
      } catch (err) {
        console.warn("[preview] Loading story failed:", err);
        setError(t("loadError"));
      } finally {
        setLoading(false);
      }
    }
    fetchStory();
  }, [storyId, router, t]);

  const pages = story
    ? buildBookPages(story, t("synopsisFallback", { name: story.characters.name }), { preview: isPreviewMode })
    : [];
  // Same preview slice as the read-only share view (lib/book-pages).
  const visiblePages = isPreviewMode ? toPreviewPages(pages) : pages;

  // The preview ends on the chapters still to paint + the printed book.
  const bookPages =
    isPreviewMode && story
      ? withTeaserEnd(visiblePages, {
          characterName: story.characters.name,
          chapters: chaptersToPaint(pages),
          order: isOutdatedPreview
            ? undefined
            : {
                title: story.title ?? story.generated_text.bookTitle,
                characterName: story.characters.name,
                coverUrl: story.cover_image_url,
                format: format === "digital_pdf" ? "pdf" : format,
                priceFrom: price(PRICING.softcover.price),
              },
        })
      : visiblePages;
  const totalPages = bookPages.length;
  /** The last spread (chapters still to paint + the printed book) is on screen. */
  const atBookEnd = totalPages > 1 && spreadIndexOf(currentPage, totalPages) >= spreadCount(totalPages) - 1;
  const endTracked = useRef(false);
  useEffect(() => {
    if (!atBookEnd || !isPreviewMode || isOutdatedPreview || endTracked.current) return;
    endTracked.current = true;
    trackEvent("preview_end");
  }, [atBookEnd, isPreviewMode, isOutdatedPreview]);

  // Keyboard navigation (not while a field or the format radios have focus)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable='true']")) return;
      if (e.key === "ArrowLeft") setCurrentPage((p) => spreadStart(Math.max(0, spreadIndexOf(p, totalPages) - 1)));
      if (e.key === "ArrowRight") setCurrentPage((p) => Math.min(totalPages - 1, spreadStart(spreadIndexOf(p, totalPages) + 1)));
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [totalPages]);

  // Filter addons: only show physical-only addons when format requires shipping
  const selectedFormatRequiresShipping = PRICING[format].requiresShipping;

  const toggleAddon = useCallback((id: AddonId) => {
    setAddons((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  // Clear physical addons when switching to digital format
  useEffect(() => {
    if (!selectedFormatRequiresShipping) {
      setAddons(new Set());
    }
  }, [selectedFormatRequiresShipping]);

  const subtotal =
    // "¿Tienes otro código?" drops the pre-applied code (Black Friday, Pack Reyes): the list price until theirs applies.
    (ownCode ? PRICING[format].price : bookPrice(format)) +
    Array.from(addons).reduce((sum, id) => sum + addonPrice(id, format), 0);

  // Title / dedication edits from the checklist sheets update the book in place.
  const handleTitleSaved = useCallback((title: string) => {
    setStory((prev) => (prev ? { ...prev, title } : prev));
  }, []);
  const handleDedicationSaved = useCallback((v: { dedication: string; senderName: string }) => {
    setStory((prev) =>
      prev
        ? { ...prev, dedication_text: v.dedication.trim() ? v.dedication : null, sender_name: v.senderName.trim() ? v.senderName : null }
        : prev,
    );
  }, []);

  // Screen 5 (the book) vs screen 6 (format + payment): the progress indicator
  // follows the checkout section once its top passes the middle of the viewport.
  // Measured on scroll/resize instead of an IntersectionObserver band: the
  // observer latched "in view" while the flipbook was still loading (short page)
  // and the header showed step 6 on arrival.
  // Two columns (lg+): the buy panel is always beside the book, so step 6 starts
  // with the first explicit format choice instead.
  const [checkoutInView, setCheckoutInView] = useState(false);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = document.getElementById("checkout-section");
      setCheckoutInView(!!el && el.getBoundingClientRect().top < window.innerHeight * 0.5);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onScroll = schedule;
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", schedule);
    // Layout grows as the flipbook loads without any scroll event: re-measure then too.
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    ro?.observe(document.body);
    schedule();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", schedule);
      ro?.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [story?.status]);
  // "Lo quiero" / teaser CTA / sticky bar before a choice: bring the format radios
  // into view (scroll-margin keeps them clear of the sticky header) and focus the
  // selected one, so arrow keys / a tap choose straight away.
  const scrollToCheckout = useCallback(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const formats = document.getElementById("formats");
    if (!formats) return;
    const r = formats.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) {
      formats.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
    formats.querySelector<HTMLInputElement>("input:checked")?.focus({ preventScroll: true });
  }, []);

  // Earlier screens stay reachable without losing anything (the draft is kept).
  const goToStep = useCallback(
    (step: number) => {
      if (step === 4) return router.push(`/create/${storyId}/generate`);
      if (step === 6) return scrollToCheckout();
      if (step === 5) return window.scrollTo({ top: 0, behavior: "smooth" });
      patchStoredDraft({ currentStep: step }, storyId);
      router.push("/create");
    },
    [router, storyId, scrollToCheckout],
  );
  const [draftMatches, setDraftMatches] = useState(false);
  useEffect(() => {
    setDraftMatches(readStoredDraft()?.createdStory?.id === storyId);
  }, [storyId]);

  // Picking a format is this shop's "add to cart" (Meta + TikTok funnel step): once per story
  // (the radio reports both click and change, and parents compare formats back and forth).
  const addToCartSent = useRef(false);
  const chooseFormat = useCallback(
    (next: BookFormat) => {
      setFormat(next);
      setFormatChosen(true);
      if (addToCartSent.current) return;
      addToCartSent.current = true;
      const key = `meapica_atc_${storyId}`;
      try {
        if (sessionStorage.getItem(key)) return;
        sessionStorage.setItem(key, "1");
      } catch {
        // storage unavailable: the ref still keeps it to once per page view
      }
      trackEvent("AddToCart", { content_ids: [next], content_type: "product", value: bookPrice(next) / 100, currency: "EUR" });
    },
    [storyId, bookPrice],
  );

  // Mobile sticky buy bar: shown while the main CTA is off-screen.
  const mainCtaRef = useRef<HTMLButtonElement | null>(null);
  const [mainCtaVisible, setMainCtaVisible] = useState(false);
  useEffect(() => {
    const el = mainCtaRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => setMainCtaVisible(entry.isIntersecting),
      { rootMargin: "0px 0px -40px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [story?.status]);

  // Every press of a pay button is counted BEFORE validation (pay_click), and a press stopped
  // by the unticked withdrawal box too (pay_blocked_consent): the sheet then asks for it.
  // `fromSheet` = the parent accepted in that sheet just now (consent state not updated yet; the
  // press was already counted when the sheet opened).
  const handleCheckout = useCallback(async (placement: PayPlacement, fromSheet = false) => {
    if (checkingOut) return;
    setPayClicked(true);
    const consented = fromSheet || withdrawalConsent;
    const payload = { placement, format, consented, value: subtotal / 100, currency: "EUR" };
    if (!fromSheet) trackEvent("pay_click", payload);
    if (!consented) {
      trackEvent("pay_blocked_consent", payload);
      setConsentPrompt(placement);
      return;
    }
    setConsentPrompt(null);
    setCheckingOut(true);
    setCheckoutError(null);
    trackEvent("InitiateCheckout", { content_ids: [format], content_type: "product" });

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storyId,
          format,
          addons: Array.from(addons),
          locale,
          withdrawalConsent: true,
          marketingOptOut,
          ownCode,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data?.error === "preview_outdated") {
          setPreviewOutdated(true);
          setCheckingOut(false);
          return;
        }
        if (data?.error === "template_unavailable") {
          // Seasonal world (Reyes) past its last order day: say so instead of "try again".
          setCheckoutError(t("templateUnavailable"));
          setCheckingOut(false);
          return;
        }
        throw new Error(data?.error === "mock_mode_checkout_disabled" ? "mock" : "checkout");
      }

      const { url } = await res.json();
      // The book is ordered from here on: the creation draft is no longer needed.
      if (readStoredDraft()?.createdStory?.id === storyId) clearStoredDraft();
      window.location.href = url;
    } catch (err) {
      console.warn("[preview] Checkout failed:", err);
      setCheckoutError(
        err instanceof Error && err.message === "mock"
          ? "DEV: checkout is disabled in MOCK_MODE (shared prod DB). Use the Mock Mode unlock button."
          : t("checkoutError"),
      );
      setCheckingOut(false);
    }
  }, [storyId, format, addons, subtotal, locale, withdrawalConsent, marketingOptOut, ownCode, checkingOut, t]);

  const acceptConsentAndPay = useCallback(() => {
    const placement = consentPrompt ?? "main";
    setWithdrawalConsent(true);
    void handleCheckout(placement, true);
  }, [consentPrompt, handleCheckout]);

  // Mobile sticky bar: formats first ("Lo quiero" only scrolls, it is not a pay press), then pay.
  const handleStickyBuy = useCallback(() => {
    if (!formatChosen) return scrollToCheckout();
    void handleCheckout("sticky");
  }, [formatChosen, scrollToCheckout, handleCheckout]);

  // "Por dentro" thumbnails: open that page in the viewer and bring the viewer into view.
  const openPage = useCallback((index: number) => {
    setCurrentPage(index);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("book-viewer")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  }, []);

  // The PDF lives in private storage: ask for a short-lived signed URL, then navigate to it.
  const handleDownloadPdf = useCallback(async () => {
    setDownloadingPdf(true);
    setDownloadError(null);
    try {
      const res = await fetch(`/api/stories/${storyId}/pdf`);
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error ?? `pdf_${res.status}`);
      window.location.href = data.url;
    } catch (err) {
      console.warn("[preview] PDF download failed:", err);
      setDownloadError(tDash("pdfNotReady"));
    } finally {
      setDownloadingPdf(false);
    }
  }, [storyId, tDash]);

  // Dev-only: bypass checkout and unlock all illustrations instantly
  const handleDevUnlock = useCallback(async () => {
    setBypassingUnlock(true);
    try {
      const res = await fetch(`/api/stories/${storyId}/complete`, { method: "POST" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Unlock failed");
      }
      // Refresh story data
      const storyRes = await fetch(`/api/stories/${storyId}`);
      if (storyRes.ok) setStory(await storyRes.json());
    } catch (err) {
      console.error("[DEV] Unlock failed:", err);
    } finally {
      setBypassingUnlock(false);
    }
  }, [storyId]);

  // ── Loading / Error states ───────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-create-bg">
        <CreationHeader rightAction="close" />
        <div className="flex flex-1 flex-col items-center justify-center px-4">
          <BrandLoader size="lg" caption={t("loadingStory")} />
        </div>
      </div>
    );
  }

  if (notAccessible) {
    return (
      <div className="flex min-h-screen flex-col bg-create-bg" data-testid="preview-not-accessible">
        <CreationHeader rightAction="close" />
        <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
          <div className="max-w-md">
            <span aria-hidden className="material-symbols-outlined text-5xl text-brand-text" data-icon="devices" />
            <h1 className="mt-4 font-display text-2xl font-bold text-secondary">{t("notAccessibleTitle")}</h1>
            <p className="mt-3 text-sm leading-relaxed text-text-muted">{t("notAccessibleBody")}</p>
            <div className="mt-8 flex flex-col items-center gap-3">
              {needsAccount && (
                <Link
                  href={`/auth/login?next=/create/${storyId}/preview`}
                  className="min-h-12 inline-flex items-center gap-2 rounded-xl bg-create-primary px-6 py-3.5 text-[19px] font-bold leading-tight text-white transition-colors hover:bg-create-primary-hover"
                >
                  <span aria-hidden className="material-symbols-outlined text-lg" data-icon="login" />
                  {t("notAccessibleLogin")}
                </Link>
              )}
              <Link href="/create" className="text-sm text-text-muted transition-colors hover:text-brand-text">
                {t("notAccessibleCreate")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !story) {
    return (
      <div className="flex min-h-screen flex-col bg-create-bg">
        <CreationHeader rightAction="close" />
        <div className="flex flex-1 flex-col items-center justify-center px-4">
          <span className="material-symbols-outlined text-5xl text-red-400" data-icon="error" aria-hidden />
          <p className="mt-4 text-base text-text-main">{error}</p>
          <Link
            href="/create"
            className="mt-6 text-sm text-brand-text hover:underline"
          >
            {t("backToCreate")}
          </Link>
        </div>
      </div>
    );
  }

  const currentTitle = story.title ?? story.generated_text.bookTitle;
  const titleSuggestions = Array.from(
    new Set([...(story.generated_text.titleOptions ?? []), currentTitle].filter(Boolean)),
  ).slice(0, 4);
  const childName = story.characters.name;
  // Purchasable preview: two columns on desktop (book | sticky buy panel).
  const showBuy = isPreviewMode && !isOutdatedPreview;
  const isDigital = format === "digital_pdf";
  const bookColors = getBookColors(story.template_id, story.characters.gender, story.characters.favorite_color);
  const spineColor = bookColors.gradientStart;
  // Back cover of the 3D mockup, from the same data as the printed one (closing art or the cover)
  const backPage = pages.find((p) => p.type === "back");
  const mockupBack =
    backPage?.type === "back"
      ? {
          imageUrl: backPage.coverImageUrl,
          synopsis: backPage.synopsis,
          subtitle: t("personalizedStory"),
          titleColor: bookColors.titleColor,
          accentColor: bookColors.accent,
          ornamentColor: bookColors.ornamentColor,
        }
      : undefined;
  const editLink = (panel: EditPanel) => {
    const EditLink = (chunks: React.ReactNode) => (
      <button
        type="button"
        onClick={() => setEditPanel(panel)}
        data-testid={`edit-link-${panel}`}
        className="font-semibold text-create-text underline decoration-create-text-sub/40 underline-offset-2 transition-colors hover:text-brand-text"
      >
        {chunks}
      </button>
    );
    return EditLink;
  };

  const sendPreviewEmail = (
    <div id="send-preview-email" className="scroll-mt-[calc(var(--creation-header-h,56px)+12px)]">
      <SendPreviewEmail storyId={storyId} childName={childName} defaultEmail={needsAccount ? null : user?.email} />
    </div>
  );
  // End of the book: "¿No se parece?" opens the look sheet; "Guárdalo" goes to the email box.
  const saveByEmail = () => {
    const box = document.getElementById("send-preview-email");
    if (!box) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    box.querySelector<HTMLInputElement>("input[type=email]")?.focus({ preventScroll: true });
  };
  // The illustrated preview scenes (what they have already seen; the mockup shows the cover),
  // first page of each picture.
  const insidePages: InsidePage[] = [];
  const seenImages = new Set<string>();
  bookPages.forEach((p, index) => {
    if (p.type === "scene" && p.imageUrl && !seenImages.has(p.imageUrl)) {
      seenImages.add(p.imageUrl);
      insidePages.push({ index, imageUrl: p.imageUrl });
    }
  });
  insidePages.splice(PREVIEW_CLEAR_SCENES);

  const titleBlock = (
    <div className="min-w-0">
      <h1 className="font-display text-lg font-bold leading-snug text-create-text-dark sm:text-xl">
        {currentTitle}
        {isPreviewMode && (
          <button
            type="button"
            onClick={() => setEditPanel("cover")}
            aria-label={tPurchase("editTitle")}
            title={tPurchase("editTitle")}
            className="ml-1.5 inline-flex h-7 w-7 translate-y-[-1px] items-center justify-center rounded-full align-middle text-create-text-sub transition-colors hover:bg-create-neutral hover:text-brand-text"
          >
            <span aria-hidden className="material-symbols-outlined text-[18px]" data-icon="edit" />
          </button>
        )}
      </h1>
      {isPreviewMode && (
        <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] leading-snug text-create-text-sub" data-testid="preview-intro">
          <span className="rounded-full bg-create-primary/10 px-2.5 py-0.5 text-xs font-bold text-brand-text">{t("previewBadge")}</span>
          <span>{t("previewIntro", { shown: PREVIEW_CLEAR_SCENES, total: TOTAL_SCENE_COUNT })}</span>
        </p>
      )}
    </div>
  );

  return (
    <div className={`min-h-screen bg-create-bg ${showBuy ? "pb-28 sm:pb-0" : ""}`}>
      <CreationHeader
        currentStep={isPreviewMode ? ((isWide ? formatChosen : checkoutInView) ? 6 : 5) : undefined}
        onBack={() => router.push(`/create/${storyId}/generate`)}
        onStepClick={goToStep}
        canStepNavigate={(step) => isPreviewMode && (step >= 4 || draftMatches)}
      />

      {showReveal && (
        <BookRevealOverlay
          coverUrl={story.cover_image_url}
          childName={story.characters.name}
          title={currentTitle}
          spineColor={spineColor}
          onDone={() => setShowReveal(false)}
        />
      )}

      <main
        className={
          showBuy
            ? "mx-auto max-w-[1520px] px-4 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-8 lg:px-8 xl:grid-cols-[minmax(0,1fr)_410px] xl:gap-12"
            : "mx-auto max-w-4xl px-4"
        }
      >
        <div className="min-w-0">
          <div className="pt-4 lg:pt-6">{titleBlock}</div>

          {/* Book viewer: on desktop as tall as the viewport allows (two square pages) */}
          <section id="book-viewer" className="py-5 sm:py-8 lg:pt-5 scroll-mt-[calc(var(--creation-header-h,56px)+12px)]">
            <div
              className="mx-auto"
              style={showBuy ? { maxWidth: "min(100%, calc((100dvh - var(--creation-header-h, 56px) - 150px) * 2))" } : undefined}
            >
              <ErrorBoundary>
                <BookViewerSwitch
                  pages={bookPages}
                  templateId={story.template_id}
                  gender={story.characters.gender}
                  favoriteColor={story.characters.favorite_color ?? undefined}
                  currentPage={currentPage}
                  onPageChange={setCurrentPage}
                  onEdit={isPreviewMode ? setEditPanel : undefined}
                  onOrder={showBuy ? scrollToCheckout : undefined}
                  hidePageCount={isPreviewMode}
                  actions={
                    isPreviewMode ? (
                      <SharePreviewButton
                        storyId={storyId}
                        childName={childName}
                        childGender={story.characters.gender}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full border border-border-light bg-white px-4 py-1.5 text-xs font-semibold text-create-text-dark transition-colors hover:border-create-primary hover:text-brand-text disabled:opacity-60"
                      />
                    ) : undefined
                  }
                />
              </ErrorBoundary>
            </div>
            {showBuy && atBookEnd && (
              <div data-testid="preview-end-actions" className="mx-auto mt-4 flex max-w-xl flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => {
                    trackEvent("preview_end_action", { action: "adjust_look" });
                    setEditPanel("protagonist");
                  }}
                  data-testid="end-adjust-look"
                  className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-create-neutral bg-white px-4 py-2.5 text-sm font-bold text-create-text-dark transition-colors hover:border-create-primary hover:text-brand-text"
                >
                  <span aria-hidden className="material-symbols-outlined text-lg" data-icon="face" />
                  {tPurchase("endAdjustLook", { name: childName })}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    trackEvent("preview_end_action", { action: "save_email" });
                    saveByEmail();
                  }}
                  data-testid="end-save-email"
                  className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-create-neutral bg-white px-4 py-2.5 text-sm font-bold text-create-text-dark transition-colors hover:border-create-primary hover:text-brand-text"
                >
                  <span aria-hidden className="material-symbols-outlined text-lg" data-icon="mail" />
                  {tPurchase("endSaveEmail")}
                </button>
              </div>
            )}
            {isPreviewMode && (
              <p className="mt-3 text-center text-xs text-create-text-sub">
                {tPurchase.rich("editLinks", {
                  title: editLink("cover"),
                  dedication: editLink("dedication"),
                  look: editLink("protagonist"),
                })}
              </p>
            )}
            {showBuy && <ShareWhatsApp storyId={storyId} childName={childName} childGender={story.characters.gender} />}
            {showBuy && isWide && sendPreviewEmail}
          </section>
        </div>

        {showBuy && (
          <aside className="pb-8 lg:sticky lg:top-[calc(var(--creation-header-h,56px)+16px)] lg:max-h-[calc(100dvh-var(--creation-header-h,56px)-24px)] lg:overflow-y-auto lg:overscroll-contain lg:py-4">
            <div className="rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(44,24,16,0.04),0_8px_24px_-12px_rgba(44,24,16,0.12)] ring-1 ring-create-neutral sm:p-6">
              <PurchasePanel
                ref={mainCtaRef}
                childName={childName}
                childGender={story.characters.gender}
                title={currentTitle}
                coverUrl={story.cover_image_url}
                spineColor={spineColor}
                back={mockupBack}
                compact={isWide}
                format={format}
                onChooseFormat={chooseFormat}
                addons={addons}
                onToggleAddon={toggleAddon}
                subtotal={subtotal}
                consent={withdrawalConsent}
                onConsentChange={setWithdrawalConsent}
                marketingOptOut={marketingOptOut}
                onMarketingOptOutChange={setMarketingOptOut}
                checkingOut={checkingOut}
                checkoutError={checkoutError}
                onCheckout={() => void handleCheckout("main")}
                insidePages={insidePages}
                scenesToCome={Math.max(0, TOTAL_SCENE_COUNT - PREVIEW_CLEAR_SCENES)}
                onOpenPage={openPage}
                linkCode={linkCode ? { ...linkCode, replaced: ownCode } : null}
                onUseOwnCode={() => setOwnCode(true)}
                ownCode={ownCode}
                onCancelOwnCode={() => setOwnCode(false)}
                packReyesCode={packReyesCode}
                devTools={
                  isMockMode ? (
                    <div data-dev-tools className="mt-4 rounded-lg border border-dashed border-amber-400 bg-amber-50 p-3">
                      <p className="mb-2 text-center text-[11px] font-bold uppercase tracking-wider text-amber-700">DEV · Mock Mode</p>
                      <button
                        type="button"
                        onClick={handleDevUnlock}
                        disabled={bypassingUnlock}
                        className="w-full rounded-lg bg-amber-500 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-amber-600 disabled:opacity-60"
                      >
                        {bypassingUnlock ? "Unlocking…" : "Unlock all scenes instantly (skip checkout)"}
                      </button>
                    </div>
                  ) : undefined
                }
              />
            </div>
          </aside>
        )}
      </main>

      {showBuy && (
        <Sheet
          open={consentPrompt !== null}
          title={tPurchase("consentSheet.title")}
          onClose={() => setConsentPrompt(null)}
          closeLabel={tPurchase("consentSheet.cancel")}
          footer={
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={acceptConsentAndPay}
                disabled={checkingOut}
                data-testid="consent-accept"
                className="min-h-12 flex w-full items-center justify-center gap-2 rounded-2xl bg-create-primary px-5 py-3.5 text-[17px] font-bold leading-tight text-white shadow-lg shadow-create-primary/20 transition-all hover:bg-create-primary-hover active:scale-[0.98] disabled:opacity-60"
              >
                {checkingOut && <Spinner className="text-lg" />}
                {tPurchase("consentSheet.accept")}
              </button>
              <button
                type="button"
                onClick={() => setConsentPrompt(null)}
                className="h-11 w-full rounded-xl text-sm font-semibold text-create-text-sub transition-colors hover:text-brand-text"
              >
                {tPurchase("consentSheet.cancel")}
              </button>
            </div>
          }
        >
          <p className="text-[15px] leading-relaxed text-create-text-dark" data-testid="consent-sheet-text">
            {tPricing("withdrawal.label")}
          </p>
          <p className="mt-3 text-[13px] leading-snug text-create-text-sub">
            {price(subtotal)} · {selectedFormatRequiresShipping ? tPurchase("ctaNotePhysical") : tPurchase("ctaNoteDigital")}
          </p>
          {checkoutError && (
            <p className="mt-2 text-xs text-red-700" role="alert">
              {checkoutError}
            </p>
          )}
        </Sheet>
      )}

      {isPreviewMode && (
        <BookEditSheets
          storyId={storyId}
          childName={story.characters.name}
          character={story.characters}
          useDraftLook={draftMatches}
          title={currentTitle}
          titleSuggestions={titleSuggestions}
          dedication={story.dedication_text ?? ""}
          senderName={story.sender_name ?? ""}
          open={editPanel}
          onOpenChange={setEditPanel}
          onTitleSaved={handleTitleSaved}
          onDedicationSaved={handleDedicationSaved}
          onChangeLook={() => goToStep(2)}
        />
      )}

      {/* PDF Download — only for fully ready stories */}
      {isFullyReady && (
        <div className="mx-auto max-w-3xl px-4 pb-6">
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloadingPdf}
            className="group mx-auto flex w-full max-w-md items-center justify-center gap-2.5 rounded-xl border-2 border-border-light bg-white px-6 py-3.5 text-sm font-bold text-secondary transition-all hover:border-create-primary hover:bg-create-primary/5 hover:text-brand-text active:scale-[0.98] disabled:opacity-60 shadow-sm"
          >
            {downloadingPdf ? (
              <Spinner className="text-lg" />
            ) : (
              <span aria-hidden className="material-symbols-outlined text-lg" data-icon="picture_as_pdf" />
            )}
            {t("downloadPdf")}
          </button>
          <p className="mt-2 text-center text-xs text-text-muted">
            {t("downloadHint")}
          </p>
          {downloadError && (
            <p className="mt-2 text-center text-xs text-red-600" role="alert">{downloadError}</p>
          )}
          {offer && <OfferCallout offer={offer} onOpen={() => setOfferSheetOpen(true)} className="mx-auto mt-6 max-w-xl" />}
          <ReorderSheet
            storyId={offerSheetOpen ? storyId : null}
            title={currentTitle}
            offer={offer}
            onClose={() => setOfferSheetOpen(false)}
          />
        </div>
      )}

      {/* ── Outdated preview (old engine): can't be bought, offer a fresh one ── */}
      {isOutdatedPreview && (
        <section id="checkout-section" className="border-t border-border-light bg-white">
          <div className="mx-auto max-w-md px-4 py-10 text-center">
            <span aria-hidden className="material-symbols-outlined mb-3 text-4xl text-brand-text" data-icon="history" />
            <h2 className="font-display text-xl font-bold text-secondary">{t("previewOutdatedTitle")}</h2>
            <p className="mt-2 text-sm text-text-muted">{t("previewOutdatedBody")}</p>
            <Link
              href={`/create?characterId=${story.character_id}`}
              className="min-h-12 mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-create-primary px-6 py-3.5 text-[19px] font-bold leading-tight text-white transition-colors hover:bg-create-primary-hover"
            >
              <span aria-hidden className="material-symbols-outlined text-lg" data-icon="auto_stories" />
              {t("previewOutdatedCta")}
            </Link>
          </div>
        </section>
      )}

      {/* Secondary: short FAQ first (doubts before paying), then the ways out (decide later:
          save / share, and on phones the email reminder), below the price, never above it. */}
      {showBuy && (
        <div className="mx-auto max-w-[1360px] px-4 pb-16 lg:px-8">
          <div className="mx-auto max-w-4xl space-y-12 border-t border-create-neutral pt-10">
            <PreviewFaq />
            <section aria-labelledby="save-later-title" data-testid="decide-later">
              <h2 id="save-later-title" className="font-display text-xl font-bold text-secondary">
                {tPurchase("secondaryTitle")}
              </h2>
              <ul className="mt-4 grid divide-y divide-create-neutral overflow-hidden rounded-2xl bg-white ring-1 ring-create-neutral md:grid-cols-2 md:divide-x md:divide-y-0">
                <LaterOption
                  icon={needsAccount ? "bookmark_add" : "bookmark_added"}
                  title={needsAccount ? tPurchase("later.saveTitle") : tPurchase("later.savedTitle")}
                  body={needsAccount ? tPurchase("later.saveBody") : tPurchase("later.savedBody")}
                >
                  <Link
                    href={needsAccount ? `/auth/login?next=/create/${storyId}/preview` : "/dashboard"}
                    className={LATER_BUTTON}
                    data-testid="later-save"
                  >
                    {needsAccount ? tPurchase("later.saveAction") : tPurchase("later.savedAction")}
                  </Link>
                </LaterOption>
                <LaterOption icon="ios_share" title={tPurchase("later.shareTitle")} body={tPurchase("later.shareBody")}>
                  <SharePreviewButton storyId={storyId} childName={childName} childGender={story.characters.gender} fullWidth className={LATER_BUTTON} />
                </LaterOption>
              </ul>
            </section>
            {!isWide && sendPreviewEmail}
          </div>
        </div>
      )}

      {showBuy && (
        <PreviewFeedback
          storyId={storyId}
          name={childName}
          paused={showReveal || editPanel !== null || consentPrompt !== null || checkingOut}
          suppressed={payClicked}
          atEnd={atBookEnd}
          onLikeness={() => setEditPanel("protagonist")}
        />
      )}

      {/* Mobile sticky buy bar: price from the first screen; formats first, then Stripe */}
      {showBuy && !mainCtaVisible && (
        <div
          data-testid="sticky-buy"
          className="fixed inset-x-0 bottom-(--cookie-banner-h) z-40 border-t border-create-neutral bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(0,0,0,0.08)] backdrop-blur sm:hidden"
        >
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-bold text-create-text-dark">
                {formatChosen ? (
                  <>
                    {/* Price first: the 19px CTA leaves ~110px at 360, so truncation eats the label, not the price */}
                    <span className="tabular-nums">{price(subtotal)}</span> · {tPricing(`${format}.label`)}
                  </>
                ) : packReyesCode && !ownCode ? (
                  tPurchase("stickyFrom", { price: price(SECOND_BOOK_PRICE_CENTS) })
                ) : (
                  <SalePrice listCents={PRICING.softcover.price} variant="from">
                    {tPurchase("stickyFrom", { price: price(PRICING.softcover.price) })}
                  </SalePrice>
                )}
              </p>
              <p className={`mt-0.5 truncate text-[11px] ${formatChosen && isDigital ? "text-create-text-sub" : "font-semibold text-success"}`}>
                {formatChosen && isDigital ? tPricing("vatIncluded") : tPurchase("stickyNote")}
              </p>
            </div>
            <button
              type="button"
              onClick={handleStickyBuy}
              disabled={checkingOut}
              className="min-h-12 flex shrink-0 items-center gap-1.5 rounded-xl bg-create-primary px-5 py-3.5 text-[19px] font-bold leading-tight text-white shadow-lg shadow-create-primary/20 transition-all active:scale-[0.98] disabled:opacity-60"
            >
              {checkingOut && <Spinner className="text-lg" />}
              {!formatChosen ? tPurchase("stickyChoose") : isDigital ? t("stickyCtaDigital") : t("stickyCtaPhysical")}
            </button>
          </div>
          {checkoutError && (
            <p className="mt-2 text-center text-xs text-red-600" role="alert">{checkoutError}</p>
          )}
        </div>
      )}

      {/* Checkout for fully ready stories (already paid, viewing complete book) */}
      {isFullyReady && (
        <section className="border-t border-border-light bg-white">
          <div className="mx-auto max-w-3xl px-4 py-8 text-center">
            <Link
              href="/dashboard"
              className="inline-flex w-full max-w-md items-center justify-center gap-2 rounded-xl border-2 border-border-light px-6 py-3.5 text-sm font-bold text-secondary transition-all hover:border-create-primary hover:bg-create-primary/5 hover:text-brand-text active:scale-[0.98]"
            >
              <span aria-hidden className="material-symbols-outlined text-lg" data-icon="library_books" />
              {t("savedGoToLibrary")}
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}

/** Secondary action in the "¿Lo decides más tarde?" options (same weight for both). */
const LATER_BUTTON_BASE =
  "inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border-2 border-create-neutral bg-white px-4 text-sm font-bold text-secondary transition-colors hover:border-create-primary hover:text-brand-text disabled:opacity-60";
const LATER_BUTTON = `${LATER_BUTTON_BASE} w-full`;

/** One of the "decide later" options: icon + title, one line, action at the foot. */
function LaterOption({ icon, title, body, children }: { icon: string; title: string; body: string; children: React.ReactNode }) {
  return (
    <li className="flex flex-col p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-tint text-brand-text">
          <span className="material-symbols-outlined text-[22px]" data-icon={icon} aria-hidden />
        </span>
        <h3 className="font-display text-base font-bold leading-tight text-create-text-dark">{title}</h3>
      </div>
      <p className="mt-2.5 text-sm leading-relaxed text-create-text-sub">{body}</p>
      <div className="mt-4 md:mt-auto md:pt-5">{children}</div>
    </li>
  );
}

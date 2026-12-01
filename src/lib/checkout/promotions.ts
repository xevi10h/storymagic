// Which code /api/checkout pre-applies (server-only). One rule for the checkout itself and for the
// order screen (GET /api/checkout/promotion), so the panel never shows a price Stripe will not charge.
//
// Candidates (Stripe takes ONE per session, so codes never stack):
//  - /r/<code> cookie: a friend's referral code (10 €, printed book) or a creator's audience code
//    (10 %, any format), never the buyer's own code; unknown / not live codes are ignored.
//  - Pack Reyes: the buyer's own 19,90 € softcover code (15 € off).
//  - Black Friday (src/lib/black-friday.ts): 20 % on the book line of a FIRST book, inside the
//    window (checked by instant) and only if the coupon exists on this Stripe account.
// The biggest saving goes first (orderPromoCandidates), the others are fallbacks if Stripe refuses
// it. Nothing is pre-applied when the buyer asked to type their own code ("¿Tienes otro código?"):
// a pre-applied code hides Stripe's code field.

import type { FulfilmentClient } from "@/lib/fulfilment/db";
import { PRICING, type BookFormat } from "@/lib/pricing";
import { buyerHasOwnCode, referralForCheckout } from "@/lib/growth/referrals";
import { secondBookPromotionForBuyer, type BuyerSecondBookCode } from "@/lib/growth/second-book";
import { getPromotionSetup } from "@/lib/growth/stripe-promotions";
import { canPreApplyReferral, REFERRAL_COOKIE, REFERRAL_DISCOUNT_CENTS } from "@/lib/promo-codes";
import { SECOND_BOOK_DISCOUNT_CENTS } from "@/lib/second-book";
import { blackFridayDiscountCents, isBlackFridayAt, orderPromoCandidates, type PromoCandidate } from "@/lib/black-friday";
import { CREATOR_AUDIENCE_PERCENT_OFF } from "@/lib/creators";

export interface CheckoutPromotions {
  /** In the order /api/checkout tries them; empty = nothing pre-applied. */
  candidates: PromoCandidate[];
  referral: Awaited<ReturnType<typeof referralForCheckout>>;
  /** The /r link code itself may be pre-applied (not the buyer's own, right format…). */
  linkEligible: boolean;
  blackFridayEligible: boolean;
  /** The Black Friday promotion code, null when eligible but missing on this Stripe account. */
  blackFridayPromo: string | null;
  /** The buyer's own Pack Reyes code when it is a candidate. */
  secondBook: BuyerSecondBookCode | null;
}

export async function checkoutPromotions(
  fulfilment: FulfilmentClient,
  input: {
    user: { id: string; email: string | null | undefined };
    format: BookFormat;
    /** "¿Tienes otro código?": nothing is pre-applied. */
    ownCode: boolean;
    /** A first book: not a reorder and no post-purchase offer (Black Friday only covers those). */
    firstBook: boolean;
    /** Raw value of the /r link cookie. */
    refCookie: string | undefined;
    now: number;
  },
): Promise<CheckoutPromotions> {
  const { user, format, ownCode } = input;
  // Link codes and Pack Reyes are skipped when the buyer holds a code of their own (unredeemed
  // gift voucher they bought, creator credit): a pre-applied code would hide Stripe's field.
  const holdsOwnCode = ownCode ? false : await buyerHasOwnCode(fulfilment, user.email);
  const referral = ownCode ? null : await referralForCheckout(fulfilment, input.refCookie);
  const linkEligible =
    !!referral && canPreApplyReferral(referral, { userId: user.id, email: user.email, format, ownCode, holdsOwnCode });
  const listCents = PRICING[format].price;
  const secondBook =
    format === "softcover" && !ownCode && !holdsOwnCode
      ? await secondBookPromotionForBuyer(fulfilment, { userId: user.id, email: user.email })
      : null;
  // Black Friday is the price the order screen shows, so it is pre-applied for voucher / credit
  // holders too: they reach Stripe's code field through "¿Tienes una tarjeta regalo u otro
  // código?", which every buyer sees during the window (PurchasePanel).
  const blackFridayEligible = !ownCode && input.firstBook && isBlackFridayAt(input.now);
  const blackFridayPromo = blackFridayEligible ? (await getPromotionSetup()).blackFriday : null;
  const candidates = orderPromoCandidates([
    secondBook ? { kind: "second_book", promotionCodeId: secondBook.promotionCodeId, savingCents: SECOND_BOOK_DISCOUNT_CENTS } : null,
    linkEligible && referral
      ? {
          kind: referral.kind,
          promotionCodeId: referral.stripe_promotion_code_id,
          savingCents: referral.kind === "creator" ? Math.round((listCents * CREATOR_AUDIENCE_PERCENT_OFF) / 100) : REFERRAL_DISCOUNT_CENTS,
        }
      : null,
    blackFridayPromo ? { kind: "black_friday", promotionCodeId: blackFridayPromo, savingCents: blackFridayDiscountCents(listCents) } : null,
  ]);
  return { candidates, referral, linkEligible, blackFridayEligible, blackFridayPromo, secondBook };
}

/** Raw value of the /r link cookie on a request (undefined when absent). */
export function referralCookie(request: Request): string | undefined {
  return request.headers
    .get("cookie")
    ?.split(/;\s*/)
    .find((c) => c.startsWith(`${REFERRAL_COOKIE}=`))
    ?.slice(REFERRAL_COOKIE.length + 1);
}

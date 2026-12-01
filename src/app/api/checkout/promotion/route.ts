import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createFulfilmentClient } from "@/lib/fulfilment/db";
import { checkoutPromotions, referralCookie } from "@/lib/checkout/promotions";

const NO_STORE = { "Cache-Control": "private, no-store" };

/**
 * The buyer's own Pack Reyes code when /api/checkout would pre-apply it on a softcover book
 * (`{ packReyes: "MEA…" }`, null otherwise), so the order screen (and the "another copy" sheet
 * without a post-purchase offer) shows 19,90 € before Stripe. Same rule as the checkout
 * (checkoutPromotions); Pack Reyes beats every other softcover code, so first book or reorder
 * gives the same answer. With a post-purchase offer no code is pre-applied: callers skip it.
 * Without "¿Tienes otro código?": the screen drops the price itself when the buyer chooses to
 * type a code. Fails soft to null.
 */
export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  try {
    const { candidates, secondBook } = await checkoutPromotions(createFulfilmentClient(), {
      user: { id: user.id, email: user.email },
      format: "softcover",
      ownCode: false,
      firstBook: true,
      refCookie: referralCookie(request),
      now: Date.now(),
    });
    const packReyes = candidates[0]?.kind === "second_book" && secondBook ? secondBook.code : null;
    return NextResponse.json({ packReyes }, { headers: NO_STORE });
  } catch (err) {
    console.error("[checkout/promotion] Lookup failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ packReyes: null }, { headers: NO_STORE });
  }
}

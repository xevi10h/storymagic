// Service-role Supabase client typed with the fulfilment columns added by
// supabase/migrations/20260927120000_resumable_fulfilment.sql.
//
// The generated src/lib/database.types.ts predates that migration; once it is
// regenerated (`supabase gen types`), FulfilmentDatabase collapses to Database and
// this overlay can be deleted. (Column sets are `type` aliases, not interfaces:
// supabase-js requires Row types assignable to Record<string, unknown>.)

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

type PublicSchema = Database["public"];
type Tables = PublicSchema["Tables"];

type WithColumns<T extends { Row: object; Insert: object; Update: object }, C extends object> = Omit<
  T,
  "Row" | "Insert" | "Update"
> & {
  Row: T["Row"] & C;
  Insert: T["Insert"] & Partial<C>;
  Update: T["Update"] & Partial<C>;
};

export type IllustrationFulfilmentColumns = {
  render_stage: string | null;
  rendered_at: string | null;
};

export type StoryFulfilmentColumns = {
  completion_lease_until: string | null;
  completion_lease_owner: string | null;
  completion_attempts: number;
  completion_next_attempt_at: string | null;
  completion_last_error: string | null;
  final_qa_pass: number;
  final_qa_done_at: string | null;
  final_generated_at: string | null;
  // 20261203120000_print_hold.sql (operator print hold; set/cleared by scripts/print-hold.mts)
  print_hold_reason: string | null;
  // 20261003200655_funnel_and_preview_reminders.sql (set by a trigger; the app only reads them)
  generation_started_at: string | null;
  preview_ready_at: string | null;
};

// 20261003200655_funnel_and_preview_reminders.sql
export type PreviewReminderRow = {
  id: string;
  story_id: string;
  email: string;
  locale: string;
  consent_at: string;
  consent_version: string;
  consent_source: string;
  /** Last reminder sent: 0 none, 1 = 1 h, 2 = 24 h, 3 = 72 h. */
  stage: number;
  last_sent_at: string | null;
  stopped_at: string | null;
  stop_reason: "purchased" | "unsubscribed" | "expired" | "story_unavailable" | null;
  /** Last unpaid expiry of a Checkout Session of the story (the next reminder goes out at once). */
  checkout_abandoned_at: string | null;
  created_at: string;
  updated_at: string;
};

export type OrderFulfilmentColumns = {
  customer_email: string | null;
  confirmation_email_sent_at: string | null;
  ready_email_sent_at: string | null;
  print_interior_path: string | null;
  print_cover_path: string | null;
  print_files_validated_at: string | null;
  gelato_submit_attempts: number;
  gelato_submit_started_at: string | null;
  gelato_next_attempt_at: string | null;
  gelato_last_error: string | null;
  gelato_status: string | null;
  fulfilment_alerted_at: string | null;
  // 20260928120000_commerce_ready.sql
  download_token: string;
  withdrawal_consent_at: string | null;
  withdrawal_consent_version: string | null;
  stripe_invoice_id: string | null;
  invoice_url: string | null;
  refunded_at: string | null;
  // 20260930140000_order_notifications.sql
  refund_email_sent_at: string | null;
  cancel_email_sent_at: string | null;
  delay_email_sent_at: string | null;
  problem_email_sent_at: string | null;
  excluded_area_email_sent_at: string | null;
  tracking_email_sent_at: string | null;
  disputed_at: string | null;
  fulfilment_hold_reason: string | null;
  // 20260930150000_admin_and_retention.sql
  fulfilment_requeued_at: string | null;
  gelato_reprint_count: number;
  // 20260930155000_upsell_offers.sql
  offer: "pdf_upgrade" | "extra_copy_repeat" | null;
  offer_source_order_id: string | null;
  // 20260930156000_marketing_email.sql (null = ordered before the opt-out existed)
  marketing_opt_out: boolean | null;
  upsell_reminder_sent_at: string | null;
  // 20261019150000_reviews.sql (shipped_at / delivered_at set by a trigger; the app only reads them)
  shipped_at: string | null;
  delivered_at: string | null;
  review_request_sent_at: string | null;
  // 20261023120000_creator_programme.sql
  promotion_code_id: string | null;
  promotion_code: string | null;
  discount_cents: number | null;
};

// 20261023120000_creator_programme.sql (rules: src/lib/creators.ts)
export type CreatorRow = {
  id: string;
  email: string;
  handle: string;
  promo_code: string;
  stripe_promotion_code_id: string;
  created_at: string;
};

export type CreatorCommissionRow = {
  id: string;
  creator_id: string;
  order_id: string;
  amount_total_cents: number;
  amount_tax_cents: number;
  amount_refunded_cents: number;
  commission_cents: number;
  created_at: string;
  updated_at: string;
};

export type CreatorWithdrawalRow = {
  id: string;
  creator_id: string;
  kind: "payout" | "credit";
  amount_cents: number;
  status: "requested" | "paid" | "cancelled" | "issued";
  request_key: string;
  iban: string | null;
  holder_name: string | null;
  tax_id: string | null;
  paid_at: string | null;
  /** Generated: amount_cents * 2 for a credit, null for a payout. */
  discount_cents: number | null;
  code: string | null;
  stripe_promotion_code_id: string | null;
  created_at: string;
  updated_at: string;
};

// 20261019150000_reviews.sql (rules: src/lib/reviews/review-content.ts)
export type ReviewRow = {
  id: string;
  order_id: string;
  rating: number;
  body: string | null;
  display_name: string;
  locale: string;
  publish_consent: boolean;
  status: "pending" | "published" | "hidden";
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

// 20261009120000_referrals_and_gift_vouchers.sql (rules: src/lib/promo-codes.ts)
export type ReferralCodeRow = {
  id: string;
  order_id: string;
  user_id: string | null;
  email: string | null;
  stripe_customer_id: string | null;
  code: string;
  stripe_promotion_code_id: string | null;
  locale: string;
  created_at: string;
};

// 20261026120000_second_book_codes.sql (rules: src/lib/second-book.ts)
export type SecondBookCodeRow = {
  id: string;
  order_id: string;
  user_id: string | null;
  email: string | null;
  code: string;
  stripe_promotion_code_id: string | null;
  locale: string;
  expires_at: string;
  redeemed_order_id: string | null;
  redeemed_at: string | null;
  created_at: string;
};

// 20261027120000_advent_subscriptions.sql (rules: src/lib/advent/calendar.ts)
export type AdventSubscriptionRow = {
  id: string;
  season: number;
  email: string;
  user_id: string | null;
  character_id: string | null;
  child_name: string;
  gender: "boy" | "girl" | "neutral";
  locale: "es" | "ca";
  consent_at: string;
  consent_version: string;
  consent_source: string;
  /** Double opt-in: null = pending (never emailed by the cron). */
  confirmed_at: string | null;
  confirm_token: string;
  /** Last confirmation email (re-sent at most every 10 minutes). */
  confirm_sent_at: string | null;
  unsubscribe_token: string;
  unsubscribed_at: string | null;
  /** Last door emailed (0 = none). */
  last_sent_day: number;
  last_sent_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ReferralRewardRow = {
  id: string;
  referral_code_id: string;
  referred_order_id: string;
  referrer_email: string;
  code: string;
  stripe_promotion_code_id: string | null;
  locale: string;
  expires_at: string;
  email_sent_at: string | null;
  created_at: string;
};

export type GiftVoucherRow = {
  id: string;
  code: string;
  format: "hardcover" | "softcover" | "digital_pdf";
  amount_cents: number;
  buyer_email: string;
  buyer_name: string | null;
  stripe_checkout_session_id: string;
  stripe_payment_id: string | null;
  stripe_invoice_id: string | null;
  stripe_promotion_code_id: string | null;
  locale: string;
  recipient_name: string | null;
  message: string | null;
  expires_at: string | null;
  redeemed_order_id: string | null;
  redeemed_at: string | null;
  refunded_at: string | null;
  email_sent_at: string | null;
  created_at: string;
};

export type NewsletterSubscriberRow = {
  id: string;
  email: string;
  subscribed_at: string | null;
  name: string | null;
  locale: string | null;
  source: string | null;
  // 20261022120000_reyes_reminder.sql
  reyes_reminder_consent_at: string | null;
  reyes_reminder_sent_at: string | null;
};

export type FulfilmentDatabase = Omit<Database, "public"> & {
  public: Omit<PublicSchema, "Tables" | "Functions"> & {
    Tables: Omit<Tables, "orders" | "stories" | "story_illustrations" | "newsletter_subscribers"> & {
      newsletter_subscribers: {
        Row: NewsletterSubscriberRow;
        Insert: Pick<NewsletterSubscriberRow, "email"> & Partial<NewsletterSubscriberRow>;
        Update: Partial<NewsletterSubscriberRow>;
        Relationships: [];
      };
      orders: WithColumns<Tables["orders"], OrderFulfilmentColumns>;
      stories: WithColumns<Tables["stories"], StoryFulfilmentColumns>;
      story_illustrations: WithColumns<Tables["story_illustrations"], IllustrationFulfilmentColumns>;
      // 20260930170000_daily_preview_cap.sql
      daily_preview_counts: {
        Row: { day: string; count: number; updated_at: string };
        Insert: { day: string; count?: number; updated_at?: string };
        Update: { day?: string; count?: number; updated_at?: string };
        Relationships: [];
      };
      // 20261117100000_preview_feedback.sql
      preview_feedback: {
        Row: { story_id: string; user_id: string; reason: string; locale: string | null; created_at: string; updated_at: string };
        Insert: { story_id: string; user_id: string; reason: string; locale?: string | null; updated_at?: string };
        Update: { reason?: string; locale?: string | null; updated_at?: string };
        Relationships: [];
      };
      preview_reminders: {
        Row: PreviewReminderRow;
        Insert: Pick<PreviewReminderRow, "story_id" | "email" | "consent_version"> & Partial<PreviewReminderRow>;
        Update: Partial<PreviewReminderRow>;
        Relationships: [];
      };
      referral_codes: {
        Row: ReferralCodeRow;
        Insert: Pick<ReferralCodeRow, "order_id" | "code"> & Partial<ReferralCodeRow>;
        Update: Partial<ReferralCodeRow>;
        Relationships: [];
      };
      second_book_codes: {
        Row: SecondBookCodeRow;
        Insert: Pick<SecondBookCodeRow, "order_id" | "code" | "expires_at"> & Partial<SecondBookCodeRow>;
        Update: Partial<SecondBookCodeRow>;
        Relationships: [];
      };
      advent_subscriptions: {
        Row: AdventSubscriptionRow;
        Insert: Pick<AdventSubscriptionRow, "email" | "child_name" | "consent_at" | "consent_version" | "unsubscribe_token" | "confirm_token"> &
          Partial<AdventSubscriptionRow>;
        Update: Partial<AdventSubscriptionRow>;
        Relationships: [];
      };
      referral_rewards: {
        Row: ReferralRewardRow;
        Insert: Pick<ReferralRewardRow, "referral_code_id" | "referred_order_id" | "referrer_email" | "code" | "expires_at"> & Partial<ReferralRewardRow>;
        Update: Partial<ReferralRewardRow>;
        Relationships: [];
      };
      gift_vouchers: {
        Row: GiftVoucherRow;
        Insert: Pick<GiftVoucherRow, "code" | "format" | "amount_cents" | "buyer_email" | "stripe_checkout_session_id" | "expires_at"> &
          Partial<GiftVoucherRow>;
        Update: Partial<GiftVoucherRow>;
        Relationships: [];
      };
      creators: {
        Row: CreatorRow;
        Insert: Pick<CreatorRow, "email" | "handle" | "promo_code" | "stripe_promotion_code_id"> & Partial<CreatorRow>;
        Update: Partial<CreatorRow>;
        Relationships: [];
      };
      creator_commissions: {
        Row: CreatorCommissionRow;
        Insert: Pick<CreatorCommissionRow, "creator_id" | "order_id" | "amount_total_cents" | "commission_cents"> &
          Partial<CreatorCommissionRow>;
        Update: Partial<CreatorCommissionRow>;
        Relationships: [];
      };
      creator_withdrawals: {
        Row: CreatorWithdrawalRow;
        // Inserts go through the creator_withdraw RPC only (balance guard).
        Insert: never;
        Update: Partial<Pick<CreatorWithdrawalRow, "status" | "paid_at" | "code" | "stripe_promotion_code_id" | "updated_at">>;
        Relationships: [];
      };
      reviews: {
        Row: ReviewRow;
        Insert: Pick<ReviewRow, "order_id" | "rating" | "display_name" | "locale"> & Partial<ReviewRow>;
        Update: Partial<ReviewRow>;
        Relationships: [];
      };
      // 20260930156000_marketing_email.sql
      email_suppressions: {
        Row: { id: string; email: string; reason: "unsubscribed" | "checkout_opt_out"; source: string | null; created_at: string };
        Insert: { id?: string; email: string; reason: "unsubscribed" | "checkout_opt_out"; source?: string | null; created_at?: string };
        Update: { id?: string; email?: string; reason?: "unsubscribed" | "checkout_opt_out"; source?: string | null; created_at?: string };
        Relationships: [];
      };
    };
    Functions: PublicSchema["Functions"] & {
      claim_ops_alert: { Args: { p_key: string; p_window_seconds: number }; Returns: boolean };
      claim_daily_preview: { Args: { p_day: string; p_cap: number }; Returns: number | null };
      creator_withdraw: {
        Args: {
          p_creator_id: string;
          p_kind: "payout" | "credit";
          p_amount_cents: number;
          p_request_key: string;
          p_code?: string | null;
          p_iban?: string | null;
          p_holder_name?: string | null;
          p_tax_id?: string | null;
        };
        Returns: CreatorWithdrawalRow;
      };
    };
  };
};

export type FulfilmentClient = SupabaseClient<FulfilmentDatabase>;

export function createFulfilmentClient(): FulfilmentClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) throw new Error("Missing Supabase service config");
  return createClient<FulfilmentDatabase>(url, serviceKey);
}

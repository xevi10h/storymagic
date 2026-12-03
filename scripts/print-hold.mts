// Operator print hold for one book (stories.print_hold_reason, 20261203120000_print_hold.sql).
// While held, a paid book's final images are rendered + QA'd, then fulfilment stops
// before finalize: no customer PDF, no "book ready" / "in production" email, no Gelato.
// The operator gets one email when the images are ready to retouch.
//
//   npx tsx --env-file=.env.local scripts/print-hold.mts status  <storyId>
//   npx tsx --env-file=.env.local scripts/print-hold.mts hold    <storyId> "<reason>"
//   npx tsx --env-file=.env.local scripts/print-hold.mts release <storyId>
//
// release clears the hold and re-queues the story's paid orders (fulfilment_requeued_at
// re-opens the cron's 48 h window); the fulfilment cron finishes the book within ~5 min:
// finalize → customer PDF → "book ready" email → Gelato → "in production" email.
// Uses .env.local (NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY): today that is PROD.
import { createClient } from "@supabase/supabase-js";

const [cmd, storyId, ...rest] = process.argv.slice(2);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
if (!["status", "hold", "release"].includes(cmd ?? "") || !UUID_RE.test(storyId ?? "")) {
  console.error('Usage: print-hold.mts status|hold|release <storyId> ["reason" for hold]');
  process.exit(2);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing (run with --env-file=.env.local)");
  process.exit(2);
}
const db = createClient(url, key, { auth: { persistSession: false } });

async function show(): Promise<void> {
  const { data: story, error } = await db
    .from("stories")
    .select("id, title, status, print_hold_reason, final_qa_done_at, final_generated_at")
    .eq("id", storyId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!story) throw new Error(`story ${storyId} not found`);
  const { data: orders, error: ordersErr } = await db
    .from("orders")
    .select("id, status, format, gelato_order_id, ready_email_sent_at, fulfilment_requeued_at")
    .eq("story_id", storyId)
    .order("created_at");
  if (ordersErr) throw new Error(ordersErr.message);
  console.log(JSON.stringify({ story, orders }, null, 2));
}

if (cmd === "hold") {
  const reason = rest.join(" ").trim();
  if (!reason) {
    console.error('hold needs a reason, e.g. "birthmark hand edit"');
    process.exit(2);
  }
  const { data, error } = await db.from("stories").update({ print_hold_reason: reason }).eq("id", storyId).select("id");
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error(`story ${storyId} not found`);
  console.log(`Held: ${storyId} (${reason})`);
} else if (cmd === "release") {
  const { data, error } = await db
    .from("stories")
    .update({ print_hold_reason: null })
    .eq("id", storyId)
    .not("print_hold_reason", "is", null)
    .select("id");
  if (error) throw new Error(error.message);
  if (!data?.length) console.log(`No hold to release on ${storyId} (re-queueing its paid orders anyway).`);
  const { data: requeued, error: requeueErr } = await db
    .from("orders")
    .update({ fulfilment_requeued_at: new Date().toISOString() })
    .eq("story_id", storyId)
    .eq("status", "paid")
    .select("id");
  if (requeueErr) throw new Error(requeueErr.message);
  console.log(`Released: ${storyId}; re-queued paid orders: ${(requeued ?? []).map((o) => o.id).join(", ") || "none"}`);
  console.log("The fulfilment cron (every 5 min) now finalizes the book, emails the customer and submits to Gelato.");
}
await show();

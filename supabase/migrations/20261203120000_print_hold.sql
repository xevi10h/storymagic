-- Print hold (2026-12-03): an operator parks a paid book after its final images are
-- rendered and QA'd, to retouch them by hand (first case: a birthmark painted onto the
-- child in story 54d0c2d1, owner request) before anything reaches the customer or Gelato.
--
-- While stories.print_hold_reason is set, src/lib/fulfilment/pipeline.ts renders every final
-- image as usual but does NOT finalize (story stays 'completing': no customer PDF, no
-- "book ready" email, no Gelato submit, so no "in production" email). It alerts the operator
-- once when the images are ready; the fulfilment cron then stops invoking the story and
-- never escalates it as stranded. Release = clear the column and re-queue the orders:
--   npx tsx --env-file=.env.local scripts/print-hold.mts release <storyId>
--
-- Server-only: written by the service role / operator script; the app only reads it.
-- DEPLOY ORDER: additive (nullable column). Apply BEFORE deploying the code (the pipeline
-- and the cron select it).
-- Rollback: alter table public.stories drop column if exists print_hold_reason;

alter table public.stories
  add column if not exists print_hold_reason text;

comment on column public.stories.print_hold_reason is
  'Operator print hold: final images render, then fulfilment stops before finalize (no PDF, no emails, no Gelato) until cleared. Set/clear with scripts/print-hold.mts.';

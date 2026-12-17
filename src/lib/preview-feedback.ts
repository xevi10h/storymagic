/** Answers to "¿Qué te frena?" on the book preview (DB check constraint: preview_feedback.reason). */
export const PREVIEW_FEEDBACK_REASONS = ["price", "likeness", "story", "later", "browsing"] as const;
export type PreviewFeedbackReason = (typeof PREVIEW_FEEDBACK_REASONS)[number];
/**
 * Visible seconds between the trigger (last spread of the book reached, or the pointer leaving
 * the page on desktop) and the question. Owner decision 2026-12-17: never while the parent is
 * still reading (the old 45 s timer covered the book on phones), and late enough at the end
 * that the "¿No se parece? Ajústalo" / "Guárdalo" buttons under the book are seen first.
 */
export const PREVIEW_FEEDBACK_DELAY_S = 8;

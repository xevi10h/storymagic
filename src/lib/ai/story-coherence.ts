// Story coherence judge — reads the manuscript as the reader will (text only, in
// page order) and answers explicit per-page questions. Pass/fail is decided in
// CODE from those answers (coherenceVerdict), never from the model's overall mood.
//
// Why it exists (2026-12-29, story 11a5561c "Nicasio", inventor, age 2, gpt-5.5):
// the deterministic checks (length, print fit, gender, refrain COUNT) all passed
// a book whose refrain "¡lo intento otra vez!" was printed on pages where nothing
// had been tried, whose page 10 ended in a broken calque of the English moral
// ("Los errores traen inventos esperando"), and that a parent found hard to
// follow. Nothing in the pipeline read the story as a story. Counting cannot
// tell whether a refrain fits a page; this step can.

import { z } from "zod";
import { callOpenAIStructured, type LLMUsage, type ReasoningEffort } from "./openai-http";

export const COHERENCE_MODEL = process.env.OPENAI_COHERENCE_MODEL || "gpt-5.4";
export const COHERENCE_REASONING = (process.env.OPENAI_COHERENCE_REASONING || "low") as ReasoningEffort;

/** Below this the book fails as a whole (1–10 scale). */
const MIN_FOLLOWABLE = 7;

export interface CoherenceScene {
  sceneNumber: number;
  type: "scene" | "bridge";
  text: string;
}

export interface CoherenceBook {
  title: string;
  refrain: string;
  scenes: CoherenceScene[];
}

const Finding = z.object({
  quote: z.string().describe("Exact words copied from this page's text."),
  why: z.string().describe("English, one short sentence."),
  clear: z.boolean().describe("true only if a parent reading aloud would have to stop because the listener cannot understand; false if it is taste, doubtful, or a picture would make it obvious."),
});

const PageSchema = z.object({
  sceneNumber: z.number().int(),
  refrain: z
    .enum(["absent", "fits", "contradicted"])
    .describe('"fits": the refrain is here and nothing on this page makes its words false (a chant of sound or mood fits any page, even when the page does not show it). "contradicted": this page makes the refrain\'s words false or absurd, e.g. "I try again!" where nothing was tried or failed.'),
  brokenSentences: z.array(Finding).describe("Sentences that are ungrammatical, unfinished, or make no sense in the book language (e.g. a word-for-word calque of another language)."),
  confusing: z.array(Finding).describe("Something the listener cannot follow: a character, object, place, problem or event used as if already known but never introduced, or a jump that skips a needed step. Empty if the page follows."),
});

const CoherenceSchema = z.object({
  pages: z.array(PageSchema),
  problem: z.object({
    scene: z.number().int().describe("Page where the story's problem is posed (0 if never)."),
    solvedScene: z.number().int().describe("Page where the child's own action solves it (0 if never solved, or solved by luck/someone else)."),
  }),
  followable: z.number().int().min(1).max(10).describe("Could a child of the given age, hearing it read aloud, follow what happens and why? 10 = effortlessly."),
  mainConfusion: z.string().describe('English, one sentence: the biggest thing that would confuse the young listener ("" if none).'),
});

export type CoherenceReview = z.infer<typeof CoherenceSchema>;

export interface CoherenceIssue {
  sceneNumber: number;
  code: "refrain_fit" | "broken_sentence" | "confusing" | "book";
  message: string;
}

export interface CoherenceResult {
  pass: boolean;
  issues: CoherenceIssue[];
  review: CoherenceReview;
  model: string;
  elapsedMs: number;
  usage: LLMUsage;
  costUsd: number;
}

const SYSTEM = `<role>
You are an experienced children's book editor. You read a picture-book manuscript exactly as a parent reading it aloud would: page by page, in order, knowing only what earlier pages said. You answer precise questions about each page; you do not rewrite anything.
</role>

<policy>
- Judge the story as text heard by a young child. Illustrations will exist, but a picture cannot introduce a named event or explain why something happens.
- Quote the exact words of the page for every finding.
- Mark a finding clear only when any attentive adult would agree. A false clear finding sends a good page to be rewritten (time, and some risk of making it worse); a missed one prints a confusing page in a book a family paid for. Both cost; be exact, not lenient and not picky.
- Style, word choice and taste are not findings. Onomatopoeia, repetition and short sentences are normal in books for ages 2-4.
- A refrain is a line repeated for the listener to say along. It does not have to be shown on every page; it only fails where the page makes its words false (\"¡Lo intento otra vez!\" on a page where nothing was tried).
- Something introduced on the page where it first appears, in words a child understands, is fine. A page that relies on something no earlier page said is not.
</policy>`;

function buildUser(book: CoherenceBook, age: number, language: string): string {
  const pages = book.scenes
    .map((s) => `<page n="${s.sceneNumber}" kind="${s.type === "bridge" ? "one-line bridge" : "page"}">\n${s.text.trim()}\n</page>`)
    .join("\n");
  return `<book_facts>
Language: ${language}
Listener age: ${age}
Title: ${book.title}
Refrain: ${book.refrain ? `«${book.refrain}»` : "(none)"}
</book_facts>

<manuscript>
${pages}
</manuscript>

Answer for every page, in order, then for the whole book.`;
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Pass/fail from the explicit answers. A finding only counts when the model
 * marked it clear AND its quote is really on that page (a quote that is not
 * there is the model inventing evidence).
 */
export function coherenceVerdict(book: CoherenceBook, review: CoherenceReview, age: number): { pass: boolean; issues: CoherenceIssue[] } {
  const issues: CoherenceIssue[] = [];
  const byNumber = new Map(book.scenes.map((s) => [s.sceneNumber, s]));
  const refrainKey = norm(book.refrain);
  for (const page of review.pages) {
    const scene = byNumber.get(page.sceneNumber);
    if (!scene) continue;
    const text = norm(scene.text);
    const real = (f: z.infer<typeof Finding>) => f.clear && f.quote.trim().length > 0 && text.includes(norm(f.quote));
    if (page.refrain === "contradicted" && refrainKey && text.includes(refrainKey)) {
      issues.push({ sceneNumber: page.sceneNumber, code: "refrain_fit", message: `the refrain «${book.refrain}» is false on this page: nothing here supports what it says, so it reads as bolted on.` });
    }
    for (const f of page.brokenSentences.filter(real)) issues.push({ sceneNumber: page.sceneNumber, code: "broken_sentence", message: `broken sentence «${f.quote}»: ${f.why}` });
    for (const f of page.confusing.filter(real)) issues.push({ sceneNumber: page.sceneNumber, code: "confusing", message: `the listener cannot follow «${f.quote}»: ${f.why}` });
  }
  if (review.followable < MIN_FOLLOWABLE) {
    issues.push({ sceneNumber: 0, code: "book", message: `hard to follow for a ${age}-year-old (${review.followable}/10): ${review.mainConfusion}` });
  }
  if (!review.problem.scene || !review.problem.solvedScene || review.problem.solvedScene < review.problem.scene) {
    issues.push({ sceneNumber: 0, code: "book", message: "the story's problem is never clearly posed and then solved by the child's own action." });
  }
  return { pass: issues.length === 0, issues };
}

export async function judgeStoryCoherence(
  book: CoherenceBook,
  opts: { age: number; language: string; model?: string; reasoningEffort?: ReasoningEffort; label?: string; timeoutMs?: number; retry?: boolean },
): Promise<CoherenceResult> {
  const model = opts.model ?? COHERENCE_MODEL;
  const res = await callOpenAIStructured({
    model,
    system: SYSTEM,
    user: buildUser(book, opts.age, opts.language),
    schemaName: "story_coherence",
    schema: CoherenceSchema,
    reasoningEffort: opts.reasoningEffort ?? COHERENCE_REASONING,
    timeoutMs: opts.timeoutMs ?? 120_000,
    retry: opts.retry,
    maxCompletionTokens: 16_000,
    label: opts.label ?? "story-coherence",
  });
  const { pass, issues } = coherenceVerdict(book, res.data, opts.age);
  return { pass, issues, review: res.data, model: res.model, elapsedMs: res.elapsedMs, usage: res.usage, costUsd: res.costUsd ?? 0 };
}

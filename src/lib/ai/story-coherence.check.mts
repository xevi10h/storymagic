// Runnable check of the story coherence gate's deterministic parts (no API calls):
//   npx tsx --tsconfig tsconfig.json src/lib/ai/story-coherence.check.mts
import assert from "node:assert/strict";
import { coherenceVerdict, type CoherenceBook, type CoherenceReview } from "./story-coherence";
import { getPlanSpec, staleRefrainViolations, templateMoral, validatePlan, type BookPlanDraft } from "./book-plan";
import { redactStoryForViewer } from "../preview-access";
import type { StoryInput } from "./story-generator";

// The printed Nicasio book (story 11a5561c, 2026-12-28), pages 1, 4, 10.
const book: CoherenceBook = {
  title: "Nicasio y Tuerca",
  refrain: "Tac, tic, toc: ¡lo intento otra vez!",
  scenes: [
    { sceneNumber: 1, type: "scene", text: "En Madrid, Nicasio juega con su cochecito naranja.\nTac, tic, toc: ¡lo intento otra vez!" },
    { sceneNumber: 4, type: "scene", text: "Clac, clac, bailan los dos.\nTac, tic, toc: ¡lo intento otra vez!" },
    { sceneNumber: 10, type: "scene", text: "Encaja en Tuerca: ¡tlin!\nLos errores traen inventos esperando." },
  ],
};
const page = (n: number, patch: Partial<CoherenceReview["pages"][number]> = {}) => ({ sceneNumber: n, refrain: "fits" as const, brokenSentences: [], confusing: [], ...patch });
const clean: CoherenceReview = { pages: [page(1), page(4), page(10, { refrain: "absent" })], problem: { scene: 6, solvedScene: 10 }, followable: 9, mainConfusion: "" };

assert.equal(coherenceVerdict(book, clean, 2).pass, true);
// A refrain contradicted on a page that carries it fails that page.
const forced = coherenceVerdict(book, { ...clean, pages: [page(1, { refrain: "contradicted" }), page(4), page(10, { refrain: "absent" })] }, 2);
assert.equal(forced.pass, false);
assert.deepEqual(forced.issues.map((i) => [i.sceneNumber, i.code]), [[1, "refrain_fit"]]);
// "contradicted" on a page that does not carry the refrain is ignored (the model mislabelled it).
assert.equal(coherenceVerdict(book, { ...clean, pages: [page(1), page(4), page(10, { refrain: "contradicted" })] }, 2).pass, true);
// A broken sentence counts only when clear AND quoted from that page.
const broken = (quote: string, clear: boolean) => coherenceVerdict(book, { ...clean, pages: [page(1), page(4), page(10, { refrain: "absent", brokenSentences: [{ quote, why: "calque", clear }] })] }, 2);
assert.equal(broken("Los errores traen inventos esperando", true).pass, false);
assert.equal(broken("Los errores traen inventos esperando", false).pass, true);
assert.equal(broken("una frase que no está en la página", true).pass, true);
// Book-level: hard to follow, or a problem never solved by the child.
assert.equal(coherenceVerdict(book, { ...clean, followable: 6 }, 2).issues[0].code, "book");
assert.equal(coherenceVerdict(book, { ...clean, problem: { scene: 6, solvedScene: 0 } }, 2).pass, false);

// Refrain count shortfall is ONE book-level violation, never "the first pages without it".
const input = { childName: "Nicasio", gender: "boy", age: 2, locale: "es", templateId: "inventor" } as StoryInput;
const scenes = Array.from({ length: 12 }, (_, i) => ({
  sceneNumber: i + 1,
  type: [3, 6, 9, 12].includes(i + 1) ? ("bridge" as const) : ("scene" as const),
  title: "T",
  text: [3, 6, 9, 12].includes(i + 1) ? "Una línea corta aquí." : `Nicasio juega en el taller con Tuerca y ríe mucho hoy. ${[8, 12].includes(i + 1) ? "¡Lo intento otra vez!" : ""}`,
  illustratedMoment: "",
  shot: { action: "", setting: "", castIds: [], worldIds: [], camera: "", shotScale: "medium" as const, light: "" },
}));
const draft = { title: "T", alternateTitles: [], refrain: "¡Lo intento otra vez!", setupPayoff: { detail: "", setupScene: 1, payoffScene: 10 }, cast: [], world: [], cover: scenes[0].shot, scenes, synopsis: "", finalMessage: "" } as BookPlanDraft;
const refrain = validatePlan(draft, input, getPlanSpec(2)).filter((v) => v.code === "refrain");
assert.equal(refrain.length, 1);
assert.equal(refrain[0].sceneNumber, 0);
assert.match(refrain[0].message, /in 1 pages; the book needs at least 5/); // slot 12 is a bridge in this fixture

// The moral reaches the prompt in the book language.
assert.equal(templateMoral("inventor", "es"), "Equivocarse también es inventar.");
assert.equal(templateMoral("inventor", "ca"), "Equivocar-se també és inventar.");
assert.equal(templateMoral("unknown-template", "es"), "Kindness matters");

// A refrain the repair replaced must not survive on any page.
const renamed = { ...draft, refrain: "Clin, clan, corazón." };
assert.deepEqual(staleRefrainViolations(renamed, ["¡Lo intento otra vez!"]).map((v) => v.sceneNumber), [8]);
assert.deepEqual(staleRefrainViolations(draft, ["¡Lo intento otra vez!"]), []); // unchanged refrain: nothing stale

// bookPlan.audit never leaves the server, not even to the owner of a bought book.
const row = { generated_text: { scenes: [], bookPlan: { title: "T", audit: { draftScenes: [] } } } };
const owner = redactStoryForViewer(row, true) as { generated_text: { bookPlan: Record<string, unknown> } };
assert.equal("audit" in owner.generated_text.bookPlan, false);
assert.equal(owner.generated_text.bookPlan.title, "T");
assert.equal("audit" in row.generated_text.bookPlan, true); // input not mutated

console.log("story-coherence checks passed");

/**
 * Story coherence eval (2026-12-29, Nicasio case). Two modes:
 *
 *   Calibrate the judge on stored plans (no generation; read-only JSON export of
 *   stories.generated_text->bookPlan, e.g. from the Supabase REST API):
 *     npx tsx --tsconfig tsconfig.json scripts/story-coherence-eval.mts --stored=<file.json> [--limit=N] [--judge-model=gpt-5.4] [--judge-reasoning=medium]
 *
 *   Generate + score fresh plans (real OpenAI calls, no DB writes):
 *     npx tsx --tsconfig tsconfig.json scripts/story-coherence-eval.mts --tag=baseline [--reps=3] [--control-reps=2] [--case=nicasio] [--reasoning=low] [--concurrency=4]
 *
 * Each generated plan is scored by the deterministic validators and by the
 * coherence judge, on the FIRST draft and on the final (post-repair/gate) plan,
 * so a defect can be attributed to the draft or to repair. Writes
 * artifacts/story-coherence-eval/<tag>/{runs.json,summary.txt}.
 */

import { readFileSync, mkdirSync, writeFileSync } from "fs";
import { resolve, join } from "path";

for (const line of readFileSync(resolve(process.cwd(), ".env.local"), "utf8").split("\n")) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
process.env.MOCK_MODE = "false";

const args = process.argv.slice(2);
const arg = (k: string) => args.find((a) => a.startsWith(`--${k}=`))?.split("=").slice(1).join("=");
if (arg("reasoning")) process.env.OPENAI_BOOK_PLAN_REASONING = arg("reasoning");
if (arg("repair-reasoning")) process.env.OPENAI_BOOK_REPAIR_REASONING = arg("repair-reasoning");
const judgeModel = arg("judge-model") ?? "gpt-5.4";
const judgeReasoning = (arg("judge-reasoning") ?? "medium") as "low" | "medium" | "high";

const bp = await import("../src/lib/ai/book-plan.ts");
const { judgeStoryCoherence } = await import("../src/lib/ai/story-coherence.ts");
const { getStoryTree } = await import("../src/lib/story-trees/index.ts");
type StoryInput = import("../src/lib/ai/story-generator.ts").StoryInput;
type CoherenceResult = import("../src/lib/ai/story-coherence.ts").CoherenceResult;

const LANG: Record<string, string> = { es: "Spanish (Spain)", ca: "Catalan", en: "English", fr: "French" };

function treePath(templateId: string, picks: number[]) {
  const tree = getStoryTree(templateId)!;
  const path: { nodeId: string; optionId: string }[] = [];
  let nodeId: string | null = tree.root;
  for (const pick of picks) {
    if (!nodeId || nodeId === tree.ending) break;
    const node = tree.nodes[nodeId];
    const opt = node.options[pick % node.options.length];
    path.push({ nodeId, optionId: opt.id });
    nodeId = opt.next;
  }
  return path;
}

async function pool<T, R>(items: T[], n: number, fn: (t: T, i: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  }));
  return out;
}

const judgeOpts = (age: number, locale: string, label: string) => ({ age, language: LANG[locale] ?? locale, model: judgeModel, reasoningEffort: judgeReasoning, label });
const brief = (j: CoherenceResult) => j.issues.map((i) => `${i.sceneNumber}:${i.code}`).join(" ");

// ── Mode 1: calibrate on stored plans ────────────────────────────────────────
const stored = arg("stored");
if (stored) {
  type Row = { id: string; template_id: string; locale: string; plan: import("../src/lib/ai/book-plan.ts").BookPlan };
  const rows = (JSON.parse(readFileSync(stored, "utf8")) as Row[]).filter((r) => r.plan?.scenes?.length === 12).slice(0, Number(arg("limit") ?? 999));
  const results = await pool(rows, Number(arg("concurrency") ?? 6), async (r) => {
    const j = await judgeStoryCoherence(
      { title: r.plan.title, refrain: r.plan.refrain, scenes: r.plan.scenes },
      judgeOpts(r.plan.age, r.locale, `judge-${r.id.slice(0, 8)}`),
    );
    console.log(`${r.id.slice(0, 8)} ${r.template_id} ${r.locale} age ${r.plan.age}: ${j.pass ? "PASS" : "FAIL"} followable ${j.review.followable} ${brief(j)}`);
    return { id: r.id, template: r.template_id, locale: r.locale, age: r.plan.age, pass: j.pass, issues: j.issues, review: j.review, ms: j.elapsedMs, cost: j.costUsd, usage: j.usage };
  });
  const tag = arg("tag") ?? `stored-${judgeModel}-${judgeReasoning}`;
  const dir = join("artifacts", "story-coherence-eval", tag);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "stored.json"), JSON.stringify(results, null, 2));
  const pass = results.filter((r) => r.pass).length;
  const cost = results.reduce((a, r) => a + r.cost, 0);
  const ms = results.map((r) => r.ms).sort((a, b) => a - b);
  console.log(`\n${tag}: ${pass}/${results.length} pass · judge $${cost.toFixed(3)} total ($${(cost / results.length).toFixed(4)}/book) · median ${(ms[Math.floor(ms.length / 2)] / 1000).toFixed(1)} s`);
  process.exit(0);
}

// ── Mode 1b: replay stored plans through the shipped gate + repair ───────────
// Paired test on production text, no plan cost: the draft score comes from an
// earlier --stored run with the same scorer (--draft-scores=<stored.json>).
const replay = arg("replay");
if (replay) {
  type Row = { id: string; template_id: string; locale: string; plan: import("../src/lib/ai/book-plan.ts").BookPlan };
  const draftScores = new Map((JSON.parse(readFileSync(arg("draft-scores")!, "utf8")) as { id: string; pass: boolean; issues: { sceneNumber: number; code: string }[] }[]).map((r) => [r.id, r]));
  const rows = (JSON.parse(readFileSync(replay, "utf8")) as Row[]).filter((r) => draftScores.has(r.id));
  const repeat = new Map((arg("repeat") ?? "").split(",").filter(Boolean).map((kv) => [kv.split(":")[0], Number(kv.split(":")[1])] as const));
  const jobs = rows.flatMap((r) => Array.from({ length: repeat.get(r.id.slice(0, 8)) ?? 1 }, (_, k) => ({ r, k: k + 1 })));
  const results = await pool(jobs, Number(arg("concurrency") ?? 6), async ({ r, k }) => {
    const p = r.plan;
    const input = { ...{ interests: [] as string[], hairColor: "#5d4037", skinTone: "#eebb99", creationMode: "solo" as const }, childName: p.childName, gender: p.gender, age: p.age, locale: r.locale, templateId: r.template_id, templateTitle: r.template_id, decisions: {} } as StoryInput;
    const rev = await bp.reviseBookPlanDraft(p, input, { start: Date.now(), repairModel: bp.BOOK_REPAIR_MODEL });
    const changed = rev.draft.scenes.filter((s, i) => s.text !== p.scenes[i].text).map((s) => s.sceneNumber);
    const final = changed.length
      ? await judgeStoryCoherence({ title: p.title, refrain: rev.draft.refrain, scenes: rev.draft.scenes }, judgeOpts(p.age, r.locale, `rescore-${r.id.slice(0, 8)}#${k}`))
      : null;
    const d = draftScores.get(r.id)!;
    const finalIssues = final ? final.issues : d.issues;
    const on = (xs: { sceneNumber: number }[], pages: number[]) => xs.filter((x) => pages.includes(x.sceneNumber)).length;
    const line = `${r.id.slice(0, 8)}#${k} ${r.template_id} ${r.locale}: gate ${rev.coherence ? (rev.coherence.pass ? "pass" : rev.coherence.issues.map((i) => `${i.sceneNumber}:${i.code}`).join(" ")) : "n/a"} · rewritten [${changed.join(",")}]${rev.draft.refrain !== p.refrain ? ` refrain→«${rev.draft.refrain}»` : ""} · scorer draft ${d.pass ? "PASS" : "FAIL"} (${d.issues.length}) → final ${final ? (final.pass ? "PASS" : "FAIL") : d.pass ? "PASS" : "FAIL"} (${finalIssues.length}) · on rewritten pages ${on(d.issues, changed)} → ${on(finalIssues, changed)} · remaining det ${rev.violations.length}`;
    console.log(line);
    return {
      id: r.id, k, line, draftPass: d.pass, finalPass: final ? final.pass : d.pass, draftIssues: d.issues, finalIssues, changed,
      gate: rev.coherence, repairs: rev.repairs, remaining: rev.violations, refrainBefore: p.refrain, refrainAfter: rev.draft.refrain,
      pages: changed.map((n) => ({ n, before: p.scenes[n - 1].text, after: rev.draft.scenes[n - 1].text })),
      cost: rev.costUsd + (final?.costUsd ?? 0), gateMs: rev.coherence?.ms ?? 0, repairMs: rev.repairMs,
    };
  });
  const tag = arg("tag") ?? "replay";
  const dir = join("artifacts", "story-coherence-eval", tag);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "replay.json"), JSON.stringify(results, null, 2));
  const n = results.length;
  const sum = (f: (r: (typeof results)[number]) => number) => results.reduce((a, r) => a + f(r), 0);
  console.log(`\n${tag}: ${n} replays · scorer pass ${sum((r) => +r.draftPass)} → ${sum((r) => +r.finalPass)} · issues ${sum((r) => r.draftIssues.length)} → ${sum((r) => r.finalIssues.length)} · gate fired ${sum((r) => +!!(r.gate && !r.gate.pass))}/${n} · books rewritten ${sum((r) => +(r.changed.length > 0))} · spend $${sum((r) => r.cost).toFixed(2)}`);
  process.exit(0);
}

// ── Mode 2: generate + score ─────────────────────────────────────────────────
const base = { interests: [] as string[], hairColor: "#5d4037", eyeColor: "#5d4037", skinTone: "#eebb99", hairstyle: "short", creationMode: "solo" as const };

interface Case { id: string; control: boolean; input: StoryInput }
const CASES: Case[] = [
  {
    // The 2026-12-28 customer complaint, inputs copied read-only from story 11a5561c + its character row.
    id: "nicasio",
    control: false,
    input: {
      ...base,
      childName: "Nicasio",
      gender: "boy",
      age: 2,
      city: "Madrid",
      favoriteColor: "#FB8C00",
      skinTone: "#fce4d6",
      templateId: "inventor",
      templateTitle: "El Taller de Inventos",
      decisions: { treePath: [{ nodeId: "c1", optionId: "robot" }, { nodeId: "c2_robot", optionId: "bulb-shelf" }, { nodeId: "c3_robot_c", optionId: "lights-off" }] },
      dedication: "Para  Nicasio; que  la lectura  siga despertando en ti  la curiosidad por descubrir  el mundo. ",
      senderName: "Tu familia ",
      locale: "es",
    },
  },
  {
    id: "inventor-ca-3",
    control: false,
    input: { ...base, childName: "Laia", gender: "girl", age: 3, city: "Girona", favoriteColor: "#43a047", templateId: "inventor", templateTitle: "El Taller d'Invents", decisions: { treePath: treePath("inventor", [2, 1, 0]) }, locale: "ca" },
  },
  {
    id: "dinosaurs-ca-3",
    control: false,
    input: { ...base, childName: "Pau", gender: "boy", age: 3, city: "Vic", templateId: "dinosaurs", templateTitle: "El Món dels Dinosaures", decisions: { treePath: treePath("dinosaurs", [1, 0, 2]) }, favoriteCompanion: "en Rocky, el seu gos", locale: "ca" },
  },
  {
    id: "pirates-es-4",
    control: false,
    input: { ...base, childName: "Martina", gender: "girl", age: 4, city: "Sevilla", templateId: "pirates", templateTitle: "Piratas del Mar Azul", decisions: { treePath: treePath("pirates", [0, 1, 1]) }, interests: ["dibujar"], locale: "es" },
  },
  {
    id: "forest-es-5",
    control: true,
    input: { ...base, childName: "Lucía", gender: "girl", age: 5, city: "Zaragoza", interests: ["animales", "dibujar"], favoriteColor: "#43a047", templateId: "forest", templateTitle: "El Bosque Mágico", decisions: { treePath: treePath("forest", [0, 0, 1]) }, locale: "es" },
  },
  {
    id: "chef-ca-6",
    control: true,
    input: { ...base, childName: "Jan", gender: "boy", age: 6, city: "Barcelona", templateId: "chef", templateTitle: "El Petit Xef", decisions: { treePath: treePath("chef", [1, 2, 0]) }, locale: "ca" },
  },
];

const tag = arg("tag") ?? "run";
const only = arg("case");
const reps = Number(arg("reps") ?? 3);
const controlReps = Number(arg("control-reps") ?? 2);
const caseReps = new Map((arg("case-reps") ?? "").split(",").filter(Boolean).map((kv) => [kv.split(":")[0], Number(kv.split(":")[1])] as const));
const jobs = CASES.filter((c) => !only || only.split(",").includes(c.id)).flatMap((c) => Array.from({ length: caseReps.get(c.id) ?? (c.control ? controlReps : reps) }, (_, r) => ({ c, rep: r + 1 })));
console.log(`[eval ${tag}] ${jobs.length} plans · plan reasoning ${process.env.OPENAI_BOOK_PLAN_REASONING || "default"} · judge ${judgeModel}/${judgeReasoning}`);

const runs = await pool(jobs, Number(arg("concurrency") ?? 4), async ({ c, rep }) => {
  const t0 = Date.now();
  const marks: Record<string, number> = {};
  try {
    const { plan, report } = await bp.generateBookPlan(c.input, {
      onProgress: (p) => {
        if (!marks.cast) marks.cast = Date.now() - t0;
        if (p.cover && !marks.cover) marks.cover = Date.now() - t0;
        if (p.scenes.length >= 3 && !marks.scene3) marks.scene3 = Date.now() - t0;
      },
    });
    const spec = bp.getPlanSpec(c.input.age);
    const scenesOf = (texts: { sceneNumber: number; text: string }[]) => texts.map((s) => ({ sceneNumber: s.sceneNumber, type: bp.getSlotType(spec, s.sceneNumber), text: s.text }));
    const changed = report.initialScenes.some((s, i) => s.text !== plan.scenes[i].text);
    const label = `${c.id}#${rep}`;
    const [jDraft, jFinal] = await Promise.all([
      judgeStoryCoherence({ title: plan.title, refrain: plan.refrain, scenes: scenesOf(report.initialScenes) }, judgeOpts(c.input.age, c.input.locale!, `judge-draft-${label}`)),
      changed ? judgeStoryCoherence({ title: plan.title, refrain: plan.refrain, scenes: scenesOf(plan.scenes) }, judgeOpts(c.input.age, c.input.locale!, `judge-final-${label}`)) : null,
    ]);
    const final = jFinal ?? jDraft;
    const key = plan.refrain ? plan.refrain.toLowerCase() : "";
    const refrainSlots = key ? plan.scenes.filter((s) => s.text.toLowerCase().includes(key)).map((s) => s.sceneNumber) : [];
    console.log(`${label}: draft ${jDraft.pass ? "PASS" : "FAIL"} [${brief(jDraft)}] → final ${final.pass ? "PASS" : "FAIL"} [${brief(final)}] · repairs ${report.repairs.map((r) => `${r.codes.join("+")}@${r.slots.join(",")}`).join(" | ") || "none"} · ${(report.totalMs / 1000).toFixed(0)} s $${report.costUsd.toFixed(3)}`);
    return {
      case: c.id, control: c.control, rep, ok: true,
      title: plan.title, refrain: plan.refrain, refrainSlots,
      totalMs: report.totalMs, planMs: report.planMs, marks,
      usage: report.usage, planCostUsd: report.costUsd,
      judgeCostUsd: jDraft.costUsd + (jFinal?.costUsd ?? 0),
      initialViolations: report.initialViolations, finalViolations: report.finalViolations, repairs: report.repairs,
      gate: (report as { gate?: unknown }).gate ?? null,
      draft: { pass: jDraft.pass, issues: jDraft.issues, followable: jDraft.review.followable },
      final: { pass: final.pass, issues: final.issues, followable: final.review.followable },
      initialScenes: report.initialScenes,
      scenes: plan.scenes.map((s) => ({ sceneNumber: s.sceneNumber, title: s.title, text: s.text })),
    };
  } catch (err) {
    console.error(`${c.id}#${rep} FAILED: ${err instanceof Error ? err.message : err}`);
    return { case: c.id, control: c.control, rep, ok: false, error: String(err) };
  }
});

const dir = join("artifacts", "story-coherence-eval", tag);
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, "runs.json"), JSON.stringify(runs, null, 2));

type Run = (typeof runs)[number] & { ok: true };
const okRuns = runs.filter((r): r is Run => r.ok);
const median = (xs: number[]) => (xs.length ? [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] : 0);
const lines: string[] = [];
const group = (name: string, rs: Run[]) => {
  if (!rs.length) return;
  const pass = rs.filter((r) => r.final.pass).length;
  const draftPass = rs.filter((r) => r.draft.pass).length;
  const det = rs.filter((r) => r.finalViolations.length === 0).length;
  const cost = rs.reduce((a, r) => a + r.planCostUsd, 0) / rs.length;
  const out = rs.reduce((a, r) => a + r.usage.outputTokens, 0) / rs.length;
  const inp = rs.reduce((a, r) => a + r.usage.inputTokens, 0) / rs.length;
  const codes = new Map<string, number>();
  for (const r of rs) for (const i of r.final.issues) codes.set(i.code, (codes.get(i.code) ?? 0) + 1);
  lines.push(
    `${name}: coherence final ${pass}/${rs.length} (draft ${draftPass}/${rs.length}) · deterministic clean ${det}/${rs.length} · followable median ${median(rs.map((r) => r.final.followable))}` +
      ` · total ${(median(rs.map((r) => r.totalMs)) / 1000).toFixed(0)} s median (max ${(Math.max(...rs.map((r) => r.totalMs)) / 1000).toFixed(0)}) · scene3 ${(median(rs.map((r) => r.marks.scene3 ?? 0)) / 1000).toFixed(0)} s` +
      ` · tokens in ${inp.toFixed(0)} out ${out.toFixed(0)} · plan $${cost.toFixed(3)}/book · issues ${[...codes].map(([k, v]) => `${k}×${v}`).join(" ") || "none"}`,
  );
};
group("ALL", okRuns);
group("ages 2-4", okRuns.filter((r) => !r.control));
group("controls 5-6", okRuns.filter((r) => r.control));
for (const c of CASES) group(`  ${c.id}`, okRuns.filter((r) => r.case === c.id));
const judgeTotal = okRuns.reduce((a, r) => a + r.judgeCostUsd, 0);
const planTotal = okRuns.reduce((a, r) => a + r.planCostUsd, 0);
lines.push(`failed runs: ${runs.length - okRuns.length} · spend: plans $${planTotal.toFixed(2)} + eval judge $${judgeTotal.toFixed(2)}`);
writeFileSync(join(dir, "summary.txt"), lines.join("\n") + "\n");
console.log("\n" + lines.join("\n"));

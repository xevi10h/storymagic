// Offline check: QA billing/key errors HOLD a paid book, other partial failures are reported.
//
//   npx tsx --tsconfig tsconfig.json scripts/qa-eval/billing-hold-check.mts
//
// No OpenAI call and no DB write: fetch is stubbed (OpenAI answers are built from the
// request's JSON schema; image URLs get a tiny JPEG). Reads one real story's plan
// read-only (service role, .env.local) to run advanceFinalImages on realistic input.
// Exit code 1 on any failed check.

import { readFileSync } from "fs";
import sharp from "sharp";

for (const line of readFileSync(".env.local", "utf8").split("\n")) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
process.env.MOCK_MODE = "false";
process.env.OPENAI_API_KEY = "sk-test-not-real";

const { createClient } = await import("@supabase/supabase-js");
const { judgeScenes } = await import("../../src/lib/ai/qa-judge");
const { advanceFinalImages } = await import("../../src/lib/ai/final-book");
const { classifyProviderError, isProviderUnavailableError } = await import("../../src/lib/fulfilment/provider-errors");

const STORY = process.argv[2] ?? "b56a53af-87b4-44c0-95b7-ea40d1fef2b5";
const check = (name: string, ok: boolean) => {
  console.log(ok ? "PASS" : "FAIL", name);
  if (!ok) process.exitCode = 1;
};

// ── fetch stub ───────────────────────────────────────────────────────────────
const BILLING = JSON.stringify({ error: { message: "You have no credits remaining.", type: "insufficient_quota", param: null, code: "credit_balance_exhausted" } });
type Mode = (schema: string, call: number) => "ok" | "billing" | "auth" | "error";
let mode: Mode = () => "ok";
let calls = 0;
const jpeg = await sharp({ create: { width: 64, height: 64, channels: 3, background: "#ddd" } }).jpeg().toBuffer();
const realFetch = globalThis.fetch;

/** Minimal instance of a strict JSON schema (first enum value, empty arrays, scores 9). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function sample(s: any): unknown {
  if (s.enum) return s.enum[0];
  const type = Array.isArray(s.type) ? s.type[0] : s.type;
  if (type === "object") return Object.fromEntries(Object.entries(s.properties ?? {}).map(([k, v]) => [k, sample(v)]));
  if (type === "array") return [];
  if (type === "integer") return 9;
  if (type === "number") return 0.5;
  if (type === "boolean") return false;
  return "";
}

globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = String(input);
  if (url.includes("api.openai.com")) {
    calls++;
    const body = JSON.parse(String(init?.body ?? "{}"));
    const schema = body.response_format?.json_schema;
    const m = mode(schema?.name ?? "", calls);
    if (m === "billing") return new Response(BILLING, { status: 429 });
    if (m === "auth") return new Response(JSON.stringify({ error: { message: "Incorrect API key", code: "invalid_api_key" } }), { status: 401 });
    if (m === "error") return new Response(JSON.stringify({ error: { message: "bad request", code: "invalid_value" } }), { status: 400 });
    const content = JSON.stringify(sample(schema.schema));
    return new Response(JSON.stringify({ model: body.model, choices: [{ message: { content } }], usage: { prompt_tokens: 10, completion_tokens: 10 } }), { status: 200 });
  }
  if (url.startsWith("https://img.test/")) return new Response(jpeg, { status: 200, headers: { "content-type": "image/jpeg" } });
  return realFetch(input, init);
}) as typeof fetch;

// ── 1. judgeScenes ───────────────────────────────────────────────────────────
const scene = (n: number) => ({ sceneNumber: n, imageUrl: "https://img.test/s.jpg", text: "Mariola pinta.", shot: "The child paints.", present: ["THE CHILD"], absent: [] });
const judge = (n: number) => judgeScenes({ scenes: Array.from({ length: n }, (_, i) => scene(i + 1)), sheet: jpeg, characters: "THE CHILD: a girl", iterationNumber: 1 });

mode = () => "billing";
calls = 0;
let r = await judge(6);
check("all billing → skipped + unavailable(out_of_credits)", !!r.skipped && r.unavailable?.kind === "out_of_credits");
check("all billing → no retries, stops early", calls <= 12);

// Credit runs out in the middle: the first 8 calls succeed (≥ 1 full review), then billing.
mode = (_s, call) => (call <= 8 ? "ok" : "billing");
calls = 0;
r = await judge(15);
check("mid-QA → verdicts kept + unavailable, not skipped", r.verdicts.length > 0 && !!r.unavailable && !r.skipped);
check("mid-QA → stops taking new scenes", r.verdicts.length < 15);

// Anatomy check fails (not billing): verdict stands, reported as incomplete.
mode = (s) => (s === "figures" ? "error" : "ok");
r = await judge(2);
check("anatomy error → verdicts kept, no hold", r.verdicts.length === 2 && !r.unavailable);
check("anatomy error → listed in incomplete", (r.incomplete ?? []).filter((x) => /anatomy check failed/.test(x)).length === 2);

// Anatomy check hits billing: hold.
mode = (s) => (s === "figures" ? "billing" : "ok");
r = await judge(2);
check("anatomy billing → unavailable", r.unavailable?.kind === "out_of_credits");

// Bad key.
mode = () => "auth";
r = await judge(2);
check("401 → unavailable(auth)", r.unavailable?.kind === "auth");

// ── 2. advanceFinalImages holds the book ─────────────────────────────────────
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
const { data, error } = await admin.from("stories").select("generated_text").eq("id", STORY).single();
if (error) throw error;
const g = data.generated_text;
const fake = (n: string) => ({ url: `https://img.test/${n}.jpg`, model: "gpt-image-2.5-sunburst", createdAt: new Date().toISOString() });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const assets: any = { ...g.imageAssets, qaVerdicts: {}, final: { ...g.imageAssets.final, mainUrl: "https://img.test/sheet.jpg", extraUrl: null }, finalCover: fake("cover"), finalHero: fake("hero"), finalMap: fake("map") };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const shots: number[] = g.imagePlan.shots.map((s: any) => s.sceneNumber);

async function runBook(m: Mode) {
  const events: string[] = [];
  let savedVerdicts = 0;
  const state = {
    storyId: "test-story",
    plan: g.imagePlan,
    assets: structuredClone(assets),
    story: g,
    finalScenes: new Map(shots.map((n) => [n, `https://img.test/scene-${n}.jpg`])),
    qaPass: 0,
    qaDone: false,
  };
  const store = {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async saveAssets(a: any) { savedVerdicts = Object.keys(a.qaVerdicts ?? {}).length; events.push("saveAssets"); },
    async saveScene() { events.push("saveScene"); },
    async saveCover() { events.push("saveCover"); },
    async saveQaPass() { events.push("saveQaPass"); },
    async saveQaDone() { events.push("saveQaDone"); },
    async onQaSkipped() { events.push("onQaSkipped"); },
    async onQaIncomplete() { events.push("onQaIncomplete"); },
  };
  mode = m;
  calls = 0;
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const p = await advanceFinalImages({ state: state as any, store, storage: admin, deadline: Date.now() + 600_000 });
    return { thrown: null as unknown, events, savedVerdicts, done: p.done };
  } catch (err) {
    return { thrown: err, events, savedVerdicts, done: false };
  }
}

let b = await runBook(() => "billing");
check("book: billing from the start → throws ProviderUnavailableError", isProviderUnavailableError(b.thrown));
check("book: pipeline outage path recognises it", classifyProviderError(b.thrown, "openai")?.kind === "out_of_credits");
check("book: never marked QA done / skipped", !b.events.includes("saveQaDone") && !b.events.includes("onQaSkipped"));

b = await runBook((_s, call) => (call <= 8 ? "ok" : "billing"));
check("book: mid-QA billing → throws (held)", isProviderUnavailableError(b.thrown));
check("book: mid-QA verdicts checkpointed before the hold", b.savedVerdicts > 0 && b.events.includes("saveAssets"));
check("book: mid-QA never marked QA done", !b.events.includes("saveQaDone"));

b = await runBook((s) => (s === "figures" ? "error" : "ok"));
check("book: anatomy error → not held, QA done, onQaIncomplete alert", !b.thrown && b.events.includes("saveQaDone") && b.events.includes("onQaIncomplete"));

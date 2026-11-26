// Run the production QA judge on ONE story's current final images, read-only.
//
//   npx tsx --tsconfig tsconfig.json scripts/qa-eval/judge-story.mts <storyId>
//
// Use it when a paid book shipped without QA ("Paid book shipped WITHOUT
// illustration QA" alert) to see which pages would have failed. Same inputs as
// the fulfilment run (qaSceneFor / qaCharacters / final sheets). Nothing is
// written to the DB, nothing is repaired or regenerated. Cost ~$0.05 per image.

import { readFileSync } from "fs";

for (const line of readFileSync(".env.local", "utf8").split("\n")) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
// The judge is a no-op in mock mode (local dev .env.local sets it).
process.env.MOCK_MODE = "false";

const { createClient } = await import("@supabase/supabase-js");
const { judgeScenes, failsQa } = await import("../../src/lib/ai/qa-judge");
const { qaSceneFor, qaCharacters } = await import("../../src/lib/ai/final-book");

const storyId = process.argv[2];
if (!storyId) throw new Error("usage: judge-story.mts <storyId>");

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
async function download(path: string): Promise<Buffer> {
  const { data, error } = await admin.storage.from("illustrations").download(path);
  if (error) throw new Error(`${path}: ${error.message}`);
  return Buffer.from(await data.arrayBuffer());
}

const { data: story, error } = await admin.from("stories").select("generated_text").eq("id", storyId).single();
if (error) throw error;
const g = story.generated_text;
const assets = g.imageAssets ?? {};
if (!g.imagePlan || !assets.final?.mainUrl) throw new Error("story has no final images");

const { data: rows, error: rowsErr } = await admin
  .from("story_illustrations")
  .select("scene_number, image_url, render_stage")
  .eq("story_id", storyId)
  .lte("scene_number", 12)
  .order("scene_number");
if (rowsErr) throw rowsErr;

// Same shot numbers as final-book.ts: scenes 1–12, cover 0, hero -1, map -2.
const images = new Map<number, string>();
for (const r of rows ?? []) if (r.image_url && String(r.render_stage).startsWith("final:")) images.set(r.scene_number, r.image_url);
if (assets.finalCover?.url) images.set(0, assets.finalCover.url);
if (assets.finalHero?.url) images.set(-1, assets.finalHero.url);
if (assets.finalMap?.url) images.set(-2, assets.finalMap.url);

const [sheet, extraSheet] = await Promise.all([download(assets.final.mainUrl), assets.final.extraUrl ? download(assets.final.extraUrl) : null]);
const scenes = [...images].map(([n, url]) => qaSceneFor(g.imagePlan, g, n, url, assets.mapGame));
console.log(`Judging ${scenes.length} images of story ${storyId}…`);
const qa = await judgeScenes({ scenes, sheet, extraSheet, characters: qaCharacters(g.imagePlan), iterationNumber: 1 });
if (qa.skipped) throw new Error(`QA skipped: ${qa.skipReason}`);
if (qa.unavailable) console.log(`STOPPED EARLY (OpenAI ${qa.unavailable.kind}): only part of the book was judged`);
for (const note of qa.incomplete ?? []) console.log(`Incomplete: ${note}`);

const name = (n: number) => (n === 0 ? "cover" : n === -1 ? "hero" : n === -2 ? "map" : `scene ${n}`);
for (const v of qa.verdicts) {
  const verdict = failsQa(v) ? (v.hardFail ? "FAIL (hard)" : "FAIL") : "pass";
  console.log(`${name(v.sceneNumber).padEnd(9)} ${verdict.padEnd(11)} ${v.score}/${v.consistencyScore}/${v.coherenceScore}  ${images.get(v.sceneNumber)}`);
  if (failsQa(v)) console.log(`          issues: ${v.issues.join("; ")}\n          fix: ${v.fix}`);
}
const missing = scenes.filter((s) => !qa.verdicts.some((v) => v.sceneNumber === s.sceneNumber)).map((s) => name(s.sceneNumber));
if (missing.length) console.log(`No verdict (review failed): ${missing.join(", ")}`);
console.log(`Cost ~$${(qa.costUsd ?? 0).toFixed(3)}`);

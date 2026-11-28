/**
 * Cover art of the all-year story worlds (public/images/templates/<id>.jpg), painted like the
 * seasonal covers. Replaced the flat Recraft vignettes on 2026-11-28 (owner: "se ven fatal al lado
 * de las de Navidad"). OpenAI gpt-image-2.5-sunburst with the Christmas cover as the style reference,
 * so every world matches it.
 *
 * Only the world, never a child: this art is also the cover background while a parent personalises
 * the book, and the printed cover paints their own child into the world.
 *
 *   npx tsx --tsconfig tsconfig.json scripts/generate-cover-art.mts [id ...]   # all worlds or the ids given
 *   OUT_DIR=/tmp/covers SUFFIX=-b npx tsx ...                                   # write candidates elsewhere
 * Needs OPENAI_API_KEY (pass it explicitly: node's --env-file stops before it in .env.local).
 */
import fs from "node:fs";
import path from "node:path";
import { generateOpenAIImage } from "@/lib/ai/openai-image";

const OUT_DIR = process.env.OUT_DIR || path.join(process.cwd(), "public", "images", "templates");
const SUFFIX = process.env.SUFFIX ?? "";
const STYLE_REF = fs.readFileSync(path.join(process.cwd(), "public", "images", "templates", "christmas.jpg"));

const BRIEF =
  "Paint a new square children's-book cover illustration in exactly the same hand-painted watercolour style, palette, " +
  "level of detail and warm storybook light as the reference image (the reference is only a style guide: do not copy " +
  "its snow, sleigh, reindeer or house). Full-bleed scene edge to edge, one clear focal point in the lower two thirds, " +
  "a calmer upper third (sky, ceiling or soft distance) where a title will be placed. No people, no children, no human " +
  "characters. No text, no letters, no signature, no border. Scene: ";

const WORLDS: Record<string, string> = {
  space: "a friendly little silver-and-red rocket resting on the cratered surface of a pale moon next to a cluster of glowing rainbow crystals; a smiling golden sun-star and ringed planets float in a deep indigo sky full of stars and soft nebula clouds.",
  pirates: "a wooden pirate ship with patched cream sails and a small flag sailing on sparkling turquoise waves near a palm-tree island at golden hour; a playful dolphin leaps beside the bow, gulls in the warm sky, a treasure chest glinting on the beach.",
  dinosaurs: "a lush prehistoric valley at sunrise: a gentle long-necked green dinosaur and a baby dinosaur hatching from its egg beside a clear lake, giant ferns and cycads, misty waterfalls and a softly smoking volcano far away under a warm peach sky.",
  forest: "an enchanted forest clearing at golden hour: ancient mossy trees with a tiny round glowing door in a trunk, a wise owl on a branch, red-capped mushrooms, fireflies and drifting sparkles, a small stream with stepping stones, warm light beams through the leaves.",
  castle: "a fairytale castle with tall towers and pennants on a hill above a sleepy village at dusk, a winding lantern-lit path to its glowing arched gate, a small friendly dragon curled on a tower, the first stars in a lavender sky.",
  candy: "a magical candy kingdom: rolling hills of ice-cream scoops, a chocolate river with marshmallow stepping stones, lollipop trees, a gingerbread cottage with icing on the roof, cotton-candy clouds in a soft pink-and-blue sky.",
  chef: "a cosy magical kitchen: a big copper pot bubbling with sparkles on an old stove, smiling vegetables peeking out, wooden spoons stirring by themselves, flour dust floating like fairy dust, copper pans on the wall, a warm window with herbs.",
  inventor: "a cosy inventor's workshop in an attic: brass gears and cogs, a half-built flying machine with canvas wings, glowing light bulbs, blueprints pinned to the walls, a tiny friendly robot on the workbench, warm light through a round window.",
  safari: "an African savanna at golden hour: a great baobab tree, a gentle elephant family walking through tall golden grass, giraffes and zebras nearby, a warm orange sun low over distant hills.",
  superhero: "a city rooftop at dusk: a red cape fluttering from a chimney as if just left behind, a small black cat watching, glowing windows of tall buildings, a bright beam of light in a dramatic sky with soft clouds.",
};

const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(WORLDS);
fs.mkdirSync(OUT_DIR, { recursive: true });
let total = 0;
await Promise.all(
  ids.map(async (id) => {
    if (!WORLDS[id]) return console.error(`unknown world ${id}`);
    try {
      const r = await generateOpenAIImage({
        model: "gpt-image-2.5-sunburst",
        quality: "high",
        size: "1024x1024",
        prompt: BRIEF + WORLDS[id],
        references: [{ data: STYLE_REF, mime: "image/jpeg" }],
        outputFormat: "jpeg",
        outputCompression: 88,
        label: `cover ${id}`,
      });
      total += r.costUsd;
      const out = path.join(OUT_DIR, `${id}${SUFFIX}.jpg`);
      fs.writeFileSync(out, r.image);
      console.log("saved", out, `$${r.costUsd.toFixed(3)}`);
    } catch (e) {
      console.error(id, e instanceof Error ? e.message : e);
    }
  }),
);
console.log(`total $${total.toFixed(2)}`);

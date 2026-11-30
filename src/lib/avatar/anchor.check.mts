// The sheet anchor must show the eye colour / freckles / glasses the parent picked
// (incident 2026-11-29: blue chosen, brown-eyed base anchored, brown printed). Reads /public only:
//   npx tsx --tsconfig tsconfig.json src/lib/avatar/anchor.check.mts
import assert from "node:assert/strict";
import sharp from "sharp";
import { buildCharacterBible } from "@/lib/ai/character-description";
import { avatarLookFromBible, avatarAnchorLayers, composeAvatarAnchor } from "@/lib/avatar/anchor";
import { AVATAR_EYE_COLORS, AVATAR_GLASSES_OPTIONS } from "@/lib/avatar/manifest";

const BASE = "/images/avatar/boy/small/light/brown-short.webp";
const bible = (over: Record<string, unknown>) =>
  buildCharacterBible({ gender: "boy", age: 2, skinTone: "#fce4d6", hairColor: "#8d6e63", hairstyle: "short", ...over });

// Every builder choice survives the Bible round trip.
for (const e of AVATAR_EYE_COLORS)
  for (const g of AVATAR_GLASSES_OPTIONS)
    for (const freckles of [false, true])
      assert.deepEqual(avatarLookFromBible(bible({ eyeColor: e.hex, glasses: g, freckles })), { eyeColor: e.id, glasses: g, freckles }, `${e.id} ${g} ${freckles}`);

// Legacy / unknown phrases fall back to the bare base (old behaviour).
assert.deepEqual(avatarLookFromBible({ identity: "a 5-year-old girl with warm brown eyes" }), { eyeColor: "brown", glasses: "none", freckles: false });

// Layers: brown = base only; blue + freckles + glasses = 4 layers in builder order.
assert.equal(avatarAnchorLayers(BASE, bible({ eyeColor: "#8d6e63" }))!.length, 1);
assert.deepEqual(
  avatarAnchorLayers(BASE, bible({ eyeColor: "#1976d2", freckles: true, glasses: "round-red" }))!.map((l) => l.key),
  ["base", "eyes", "freckles", "glasses"],
);
assert.equal(avatarAnchorLayers("/images/avatar/boy/huge/light/brown-short.webp", bible({ eyeColor: "#1976d2" })), null);
assert.equal(avatarAnchorLayers("https://evil.example/x.webp", bible({ eyeColor: "#1976d2" })), null);

// The composite really has blue irises where the base has brown ones.
assert.equal(await composeAvatarAnchor(BASE, bible({ eyeColor: "#8d6e63" })), null);
const png = await composeAvatarAnchor(BASE, bible({ eyeColor: "#1976d2" }));
assert.ok(png);
// Eye band of the 512 px portrait (both irises sit around y≈245, x≈220 and ≈285).
const eyeBand = async (img: Buffer | string) => {
  const { data } = await sharp(img).extract({ left: 200, top: 232, width: 110, height: 26 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let blue = 0;
  for (let i = 0; i < data.length; i += 3) if (data[i + 2] > data[i] + 25) blue++;
  return blue;
};
const before = await eyeBand(`public${BASE}`);
const after = await eyeBand(png!);
assert.ok(after > before + 40, `blue pixels in the eye band: base ${before}, composite ${after}`);
console.log(`anchor.check OK (eye band blue px: base ${before} → composite ${after})`);

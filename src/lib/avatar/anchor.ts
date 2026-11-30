// Server-only: the avatar exactly as the parent saw it in the builder, as the
// face anchor of every character sheet.
//
// The builder shows base + eye/freckle/glasses overlays (manifest.ts), but only
// the base path is stored (characters.avatar_url, character_preps.avatar_ref,
// imagePlan.avatarUrl). Every base has BROWN eyes painted in, so anchoring a sheet
// on the bare base while the Bible says "clear blue eyes" gave the image model two
// contradicting references, and it often followed the image (incident 2026-11-29,
// order f2192e53: blue chosen, brown printed). The overlays are derived from the
// Bible, which is frozen into every plan, so old stories get the right anchor too.

import { readFile } from "node:fs/promises";
import path from "node:path";
import { getSiteUrl } from "@/lib/email/send";
import { EYE_COLOR_MAP, glassesDescription, type CharacterBible } from "@/lib/ai/character-description";
import {
  AVATAR_AGE_BANDS,
  AVATAR_EYE_COLORS,
  AVATAR_GLASSES_OPTIONS,
  avatarEyesSrc,
  avatarFrecklesSrc,
  avatarGlassesSrc,
  type AvatarAgeBand,
  type AvatarEyeColor,
  type AvatarGender,
  type AvatarGlasses,
  type AvatarLayer,
} from "./manifest";

/** Reads an avatar asset from /public (local) or the site URL (Vercel: /public is not bundled). Never a request-derived host. */
export async function loadAvatarAsset(src: string): Promise<Buffer> {
  const assetPath = src.split("?")[0];
  if (!/^\/images\/avatar\/[a-z0-9/-]+\.webp$/.test(assetPath)) throw new Error("avatar asset path rejected");
  try {
    return await readFile(path.join(process.cwd(), "public", assetPath));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
  }
  const res = await fetch(`${getSiteUrl()}${src}`, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`avatar asset ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

export interface AvatarLook {
  eyeColor: AvatarEyeColor;
  freckles: boolean;
  glasses: AvatarGlasses;
}

/**
 * The builder choices behind a Bible. Exact, because buildCharacterBible writes
 * these phrases from the same maps; an unknown phrase falls back to the base
 * (brown eyes, no freckles, no glasses), i.e. today's behaviour.
 */
export function avatarLookFromBible(bible: Pick<CharacterBible, "identity">): AvatarLook {
  const id = bible.identity;
  const eye = AVATAR_EYE_COLORS.find((e) => {
    const phrase = EYE_COLOR_MAP[e.hex];
    return !!phrase && id.includes(phrase);
  });
  const glasses = AVATAR_GLASSES_OPTIONS.find((g) => {
    const phrase = g === "none" ? null : glassesDescription(g);
    return !!phrase && id.includes(phrase);
  });
  return {
    eyeColor: eye?.id ?? "brown",
    freckles: id.includes("a sprinkle of freckles across"),
    glasses: glasses ?? "none",
  };
}

/** /images/avatar/{gender}/{band}/{skin}/{hair}-{style}.webp → its overlay layers for this Bible. */
export function avatarAnchorLayers(basePath: string, bible: Pick<CharacterBible, "identity">): AvatarLayer[] | null {
  const m = basePath.match(/^\/images\/avatar\/(boy|girl|neutral)\/([a-z]+)\/[a-z-]+\/[a-z0-9-]+\.webp$/);
  if (!m || !AVATAR_AGE_BANDS.some((b) => b.id === m[2])) return null;
  const gender = m[1] as AvatarGender;
  const band = m[2] as AvatarAgeBand;
  const look = avatarLookFromBible(bible);
  // Same order and blends as avatarLayers (what WatercolorAvatar shows).
  const layers: AvatarLayer[] = [{ src: basePath, blend: "normal", key: "base" }];
  const eyes = avatarEyesSrc(gender, band, look.eyeColor);
  if (eyes) layers.push({ src: eyes, blend: "normal", key: "eyes" });
  if (look.freckles) layers.push({ src: avatarFrecklesSrc(gender, band), blend: "multiply", key: "freckles" });
  if (look.glasses !== "none") layers.push({ src: avatarGlassesSrc(gender, band, look.glasses), blend: "normal", key: "glasses" });
  return layers;
}

/**
 * The composited anchor (PNG), or null when the base alone already is what the
 * parent saw (brown eyes, no overlays) or the path is not a matrix base.
 */
export async function composeAvatarAnchor(basePath: string, bible: Pick<CharacterBible, "identity">): Promise<Buffer | null> {
  const layers = avatarAnchorLayers(basePath, bible);
  if (!layers || layers.length < 2) return null;
  const sharp = (await import("sharp")).default;
  const [base, ...overlays] = await Promise.all(layers.map((l) => loadAvatarAsset(l.src)));
  return sharp(base)
    .composite(overlays.map((input, i) => ({ input, blend: layers[i + 1].blend === "multiply" ? "multiply" : "over" })))
    .png()
    .toBuffer();
}

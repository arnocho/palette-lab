import { normalizeHex, oklchToHex } from "@/lib/color";
import { MAX_BANDS, MIN_BANDS } from "@/lib/palette";

// Each scheme places hues within `spread` degrees of the base hue plus one of its `centers`.
const SCHEMES = [
  { name: "analogous", centers: [0], spread: 40 },
  { name: "complementary", centers: [0, 180], spread: 15 },
  { name: "triadic", centers: [0, 120, 240], spread: 15 },
] as const;

// mulberry32: a small seeded generator, so the same seed always gives the same palette.
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(items: readonly T[], rand: () => number): T {
  const item = items[Math.floor(rand() * items.length)];
  if (item === undefined) {
    throw new Error("Cannot pick from an empty list");
  }
  return item;
}

/**
 * `count` colors that go together, as "#RRGGBB". In OKLCH: hues from one scheme (analogous, complementary or
 * triadic) around a random base, lightness evenly spaced from 0.30 to 0.90 in random order, chroma from 0.05
 * to 0.15 lowered where sRGB cannot show it. The same seed gives the same palette.
 */
export function generatePalette(count: number, seed: number): string[] {
  if (!Number.isInteger(count) || count < MIN_BANDS || count > MAX_BANDS) {
    throw new Error(`A palette holds ${MIN_BANDS} to ${MAX_BANDS} colors, got ${count}`);
  }
  // The draws below run in a fixed order; reordering them changes the palette every seed gives.
  const rand = mulberry32(seed);
  const base = rand() * 360;
  const scheme = pick(SCHEMES, rand);
  const lightnesses = Array.from({ length: count }, (_, i) => 0.3 + (0.6 * i) / (count - 1));
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [lightnesses[i], lightnesses[j]] = [lightnesses[j] ?? 0, lightnesses[i] ?? 0];
  }
  // Lightness steps are at least 0.066 apart, so no two colors can round to the same hex code.
  return lightnesses.map((l) => {
    const h = base + pick(scheme.centers, rand) + (rand() * 2 - 1) * scheme.spread;
    const c = 0.05 + rand() * 0.1;
    return oklchToHex({ l, c, h });
  });
}

/**
 * A palette of the same size, never the one given, from the seeds `nextSeed` hands out: each locked band keeps its
 * color and each other band takes the color at its place in a new palette. Null when every band is locked, since
 * nothing can change. Different seeds give different colors at an unlocked place, so a repeat needs the same seed
 * again and the loop ends on the next one.
 */
export function generateNewPalette(
  current: readonly string[],
  nextSeed: () => number,
  locked: readonly boolean[] = [],
): string[] | null {
  if (current.every((_, i) => locked[i])) return null;
  const shown = current.map(normalizeHex);
  let palette: string[];
  do {
    palette = generatePalette(current.length, nextSeed()).map((color, i) => (locked[i] ? (shown[i] ?? color) : color));
  } while (palette.join() === shown.join());
  return palette;
}

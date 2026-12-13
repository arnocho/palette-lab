import { hexToOklch, normalizeHex, oklchToHex } from "@/lib/color";

/** The eleven shade names, lightest first. */
export const SHADE_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;

// This product's own target OKLCH lightness for each step, in SHADE_STEPS order: not Tailwind's.
const TARGETS = [0.97, 0.93, 0.87, 0.79, 0.7, 0.62, 0.54, 0.46, 0.38, 0.3, 0.22] as const;

/**
 * The index in SHADE_STEPS of the step that holds the color itself: the step whose target is nearest its
 * lightness, the lighter one on a tie. Throws on a code that is not six hex digits.
 */
export function shadeBaseIndex(hex: string): number {
  const { l } = hexToOklch(normalizeHex(hex));
  let own = 0;
  let nearest = Infinity;
  TARGETS.forEach((target, i) => {
    // Strictly nearer only, so a tie keeps the lighter step found first.
    if (Math.abs(target - l) < nearest) {
      nearest = Math.abs(target - l);
      own = i;
    }
  });
  return own;
}

/**
 * Eleven "#RRGGBB" shades of a color, 50 to 950. The color sits unchanged at its own step (shadeBaseIndex);
 * every other step keeps its hue and chroma at the step's target, with the chroma lowered where sRGB cannot
 * show it. Throws on a code that is not six hex digits.
 */
export function shadeScale(hex: string): string[] {
  const color = normalizeHex(hex);
  const { c, h } = hexToOklch(color);
  const own = shadeBaseIndex(color);
  return TARGETS.map((target, i) => (i === own ? color : oklchToHex({ l: target, c, h })));
}

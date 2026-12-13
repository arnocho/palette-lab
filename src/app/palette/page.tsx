import type { Viewport } from "next";
import { PaletteScreen } from "@/components/palette-screen";
import { SAMPLE_PALETTE } from "@/lib/palette";
import { HOME_WHITE } from "@/lib/sheets";

// Light, as the home page: the white strip runs into the browser's own bar.
export const viewport: Viewport = {
  themeColor: HOME_WHITE,
};

export default function PalettePage() {
  return <PaletteScreen colors={SAMPLE_PALETTE} />;
}

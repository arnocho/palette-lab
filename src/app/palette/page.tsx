import { PaletteScreen } from "@/components/palette-screen";
import { SAMPLE_PALETTE } from "@/lib/palette";

export default function PalettePage() {
  return <PaletteScreen colors={SAMPLE_PALETTE} />;
}

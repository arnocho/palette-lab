import { PaletteScreen } from "@/components/palette-screen";
import { SAMPLE_PALETTE } from "@/lib/palette";

export default function Home() {
  return <PaletteScreen colors={SAMPLE_PALETTE} />;
}

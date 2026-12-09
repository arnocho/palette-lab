import { PaletteView } from "@/components/palette-view";
import { SAMPLE_PALETTE } from "@/lib/palette";

export default function Home() {
  return (
    <div className="flex h-dvh flex-col">
      <main className="flex min-h-0 flex-1 flex-col">
        <h1 className="sr-only">palette-lab</h1>
        <PaletteView colors={SAMPLE_PALETTE} />
      </main>
      <footer className="flex h-12 shrink-0 items-center justify-between bg-bar px-4 text-sm text-paper">
        <span className="font-medium">palette-lab</span>
        <span className="text-paper-muted">Sample palette</span>
      </footer>
    </div>
  );
}

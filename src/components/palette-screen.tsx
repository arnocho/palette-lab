"use client";

import { useEffect, useRef, useState } from "react";
import { PaletteView } from "@/components/palette-view";

const COPIED_MESSAGE_MS = 1500;
const SOURCE_URL = "https://github.com/arnocho/palette-lab";

type PaletteScreenProps = {
  colors: readonly string[];
};

/** The whole screen: the palette and the bottom bar, which links to the source and reports what was copied. */
export function PaletteScreen({ colors }: PaletteScreenProps) {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy(hex: string) {
    try {
      await navigator.clipboard.writeText(hex);
    } catch {
      // Insecure context or permission denied: say nothing rather than claim a copy.
      return;
    }
    clearTimeout(timer.current);
    setCopied(hex);
    timer.current = setTimeout(() => setCopied(null), COPIED_MESSAGE_MS);
  }

  return (
    <div className="flex h-dvh flex-col">
      <main className="flex min-h-0 flex-1 flex-col">
        <h1 className="sr-only">palette-lab</h1>
        <PaletteView colors={colors} onCopy={copy} />
      </main>
      <footer className="flex h-12 shrink-0 items-center justify-between bg-bar px-4 text-sm text-paper">
        <div className="flex items-center gap-4">
          <span className="font-medium">palette-lab</span>
          <a
            href={SOURCE_URL}
            className="inline-flex h-11 items-center px-1 text-paper-muted underline underline-offset-4 hover:text-paper"
          >
            Source code
          </a>
        </div>
        <span className="text-paper-muted">
          {/* Mounted from the first render so screen readers announce the change. */}
          <span role="status" className="text-paper">
            {copied ? `Copied ${copied}` : ""}
          </span>
          {copied ? null : "Sample palette"}
        </span>
      </footer>
    </div>
  );
}

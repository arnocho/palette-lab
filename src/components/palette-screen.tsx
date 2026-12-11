"use client";

import { useEffect, useRef, useState } from "react";
import { PaletteView } from "@/components/palette-view";
import { insertMidpoint, removeAt } from "@/lib/palette";

const COPIED_MESSAGE_MS = 1500;
const SOURCE_URL = "https://github.com/arnocho/palette-lab";

type PaletteScreenProps = {
  colors: readonly string[];
};

/** The whole screen: the palette and the bottom bar, which links to the source and reports what was copied. */
export function PaletteScreen({ colors }: PaletteScreenProps) {
  const [palette, setPalette] = useState<readonly string[]>(colors);
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function insert(index: number) {
    setPalette((current) => insertMidpoint(current, index));
  }

  function remove(index: number) {
    setPalette((current) => removeAt(current, index));
  }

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
        <PaletteView colors={palette} onCopy={copy} onInsert={insert} onRemove={remove} />
      </main>
      <footer className="flex h-12 shrink-0 items-center justify-between bg-bar px-4 text-sm text-paper">
        <div className="flex items-center gap-4">
          <span className="font-medium">palette-lab</span>
          <a
            href={SOURCE_URL}
            className="group inline-flex h-11 items-center px-1 text-paper-muted outline-none! hover:text-paper"
          >
            {/* The ring hugs the text: a ring on the 44 px box would spill past the 48 px bar. */}
            <span className="underline underline-offset-4 group-focus-visible:outline-3 group-focus-visible:outline-offset-2 group-focus-visible:outline-focus">
              Source code
            </span>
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

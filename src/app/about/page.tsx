import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { normalizeHex, readableTextColor } from "@/lib/color";
import { paletteAddress, paletteFromSearchParams, SAMPLE_PALETTE } from "@/lib/palette";
import { SOURCE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "About palette-lab",
  description:
    "What palette-lab is and how to use it: copy a hex code, add a color between two bands, remove a band.",
};

/**
 * A text page that presents palette-lab, with the sample palette as its only color, and sends the visitor to the
 * palette the address carries: the one they came from.
 */
export default function AboutPage({ searchParams }: PageProps<"/about">) {
  return (
    <main>
      <section className="mx-auto max-w-2xl px-4 pt-16 pb-12 md:px-8 md:pt-24">
        <h1 className="text-4xl leading-tight font-semibold text-balance md:text-6xl">
          Color palettes that fill the screen
        </h1>
        <p className="mt-4 text-lg text-paper-muted">
          palette-lab shows a palette as bands of color, each with its hex code, and lets you change
          it in place.
        </p>
      </section>
      {/* role="list" keeps the list semantics in Safari, which drops them when list-style is none. */}
      <ol
        role="list"
        aria-label="Sample palette"
        className="flex w-full flex-col md:h-[min(28rem,60svh)] md:flex-row"
      >
        {SAMPLE_PALETTE.map((raw) => {
          const hex = normalizeHex(raw);
          return (
            <li
              key={hex}
              className="@container-[size] flex h-16 min-w-0 items-center justify-center p-[5px] md:h-auto md:flex-1"
              style={{ backgroundColor: hex, color: readableTextColor(hex) }}
            >
              <span className="font-display hex-code">{hex.slice(1)}</span>
            </li>
          );
        })}
      </ol>
      <section className="mx-auto max-w-2xl px-4 py-12 md:px-8 md:py-16">
        <h2 className="text-2xl font-semibold">What you can do</h2>
        <ul className="mt-4 space-y-3 text-lg">
          <li>Copy a hex code with the copy button under it.</li>
          <li>Add a color between two bands with the + button where they meet.</li>
          <li>Remove a band with the × button under its hex code.</li>
        </ul>
        {/* With Cache Components, searchParams may only be awaited under Suspense. The fallback is the same block,
            so nothing moves when the address arrives. */}
        <Suspense fallback={<OpenPalette href="/palette" />}>
          <AddressedOpenPalette searchParams={searchParams} />
        </Suspense>
        <p className="mt-12 text-paper-muted">
          palette-lab is the test bench of a software factory.{" "}
          <a href={SOURCE_URL} className="text-paper underline underline-offset-4">
            Source code
          </a>
        </p>
      </section>
    </main>
  );
}

async function AddressedOpenPalette({ searchParams }: Pick<PageProps<"/about">, "searchParams">) {
  return <OpenPalette href={paletteAddress(paletteFromSearchParams(await searchParams))} />;
}

function OpenPalette({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="mt-10 inline-flex h-12 items-center bg-paper px-6 font-semibold text-ink hover:bg-paper-muted"
    >
      Open the palette
    </Link>
  );
}

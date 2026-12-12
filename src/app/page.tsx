import Link from "next/link";
import { BAR_LINK_CLASS, BAR_LINK_LABEL_CLASS } from "@/components/bar-link";
import { HomeHeadline } from "@/components/home-headline";
import { PaletteColumns } from "@/components/palette-columns";

/** The home page: a huge headline that catches the palette colors, beside palettes drifting in columns. */
export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-12 shrink-0 items-center justify-between px-4 text-sm md:px-8">
        <span className="font-medium">palette-lab</span>
        <Link href="/about" className={BAR_LINK_CLASS}>
          <span className={BAR_LINK_LABEL_CLASS}>About</span>
        </Link>
      </header>
      <main className="flex flex-1 flex-col lg:grid lg:grid-cols-[7fr_5fr]">
        <section className="px-4 pt-8 pb-12 md:px-8 lg:flex lg:flex-col lg:justify-center lg:py-12">
          <HomeHeadline text="Fill the screen with color" />
          <p className="mt-6 max-w-md text-lg text-paper-muted">
            Each color takes a whole band of the screen, with its hex code. Copy one, add a color between
            two, or remove one.
          </p>
          <Link
            href="/palette"
            className="mt-8 inline-flex h-12 items-center self-start bg-paper px-6 font-semibold text-ink hover:bg-paper-muted"
          >
            Open the palette
          </Link>
        </section>
        <div className="relative h-[60svh] lg:h-auto">
          <PaletteColumns />
        </div>
      </main>
    </div>
  );
}

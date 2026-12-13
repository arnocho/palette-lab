import { Suspense } from "react";
import { PaletteScreen } from "@/components/palette-screen";
import { paletteFromSearchParams } from "@/lib/palette";

// With Cache Components, searchParams may only be awaited under a Suspense boundary. The empty fallback shows the
// ink page for the instant before the stream, never the sample palette in place of the one the address asks for.
export default function PalettePage({ searchParams }: PageProps<"/palette">) {
  return (
    <Suspense>
      <AddressedPalette searchParams={searchParams} />
    </Suspense>
  );
}

async function AddressedPalette({ searchParams }: Pick<PageProps<"/palette">, "searchParams">) {
  return <PaletteScreen colors={paletteFromSearchParams(await searchParams)} />;
}

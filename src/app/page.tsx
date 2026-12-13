import type { Viewport } from "next";
import { HomeSheets } from "@/components/home-sheets";
import { HOME_WHITE } from "@/lib/sheets";

// The home page is light: its white strip runs into the browser's own bar.
export const viewport: Viewport = {
  themeColor: HOME_WHITE,
};

/** The home page: five overlapping sheets of a showcase palette, each overlap the color between. */
export default function Home() {
  return <HomeSheets />;
}

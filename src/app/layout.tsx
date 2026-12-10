import type { Metadata, Viewport } from "next";
import { Anybody, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

// Display face: a variable width axis lets the hex codes run condensed and tall.
const anybody = Anybody({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-anybody",
});

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-sans",
});

export const metadata: Metadata = {
  title: "palette-lab",
  description: "A color palette generator where the colors take the whole screen.",
};

export const viewport: Viewport = {
  themeColor: "#14181C",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${anybody.variable} ${plexSans.variable}`}>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}

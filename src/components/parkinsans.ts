import { Parkinsans } from "next/font/google";

// The look's one typeface, loaded here once and imported by the pages that use it rather than by the root
// layout, which /palette shares. Next has no metrics for it to shape a fallback, and the build warns unless that
// step is off.
export const parkinsans = Parkinsans({ subsets: ["latin"], adjustFontFallback: false });

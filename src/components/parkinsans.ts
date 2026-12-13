import { Parkinsans } from "next/font/google";

// The one typeface of / and /palette, loaded with the pages that use it rather than in the root layout every route shares.
// Next has no metrics for it to shape a fallback, and the build warns unless that step is off.
export const parkinsans = Parkinsans({ subsets: ["latin"], adjustFontFallback: false });

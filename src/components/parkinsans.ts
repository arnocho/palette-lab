import { Parkinsans } from "next/font/google";

// The look's one typeface, used by /, /about and /palette, loaded here once rather than in the root layout every
// route shares. Next has no metrics for it to shape a fallback, and the build warns unless that step is off.
export const parkinsans = Parkinsans({ subsets: ["latin"], adjustFontFallback: false });

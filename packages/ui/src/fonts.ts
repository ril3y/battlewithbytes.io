import { Geist, Geist_Mono } from "next/font/google";

/**
 * The two faces every app uses: Geist for prose and labels, Geist Mono for
 * code, data, measurements and the terminal-voice controls.
 * Next downloads them at build time and serves them from the app itself.
 */
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Put this on <html> so the theme's font stacks resolve everywhere. */
export const bwbFontClassName = `${geistSans.variable} ${geistMono.variable}`;

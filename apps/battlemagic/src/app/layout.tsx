import type { Metadata } from "next";
import { bwbFontClassName } from "@battlewithbytes/ui/fonts";
import "./globals.css";
import "./battlemagic.css";

export const metadata: Metadata = {
  title: "BattleMagic - Black Magic Probe Debugger",
  description:
    "Professional browser-based debugging interface for Black Magic Probe. Real-time GDB debugging and UART monitoring in a split-panel interface. No installation required.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={bwbFontClassName}>
      <body>{children}</body>
    </html>
  );
}

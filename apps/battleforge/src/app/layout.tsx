import type { Metadata } from "next";
import { bwbFontClassName } from "@battlewithbytes/ui/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "BattleForge - Web-Based Embedded Compiler",
  description: "Browser-based C compiler for embedded systems",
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

import type { Metadata } from "next";
import { AppFooter, AppHeader } from "@battlewithbytes/ui";
import { bwbFontClassName } from "@battlewithbytes/ui/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ohm's Law Calculator",
  description:
    "Calculate voltage, current, resistance, and power using Ohm's Law with an interactive visualization and detailed explanations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={bwbFontClassName}>
      <body className="flex min-h-screen flex-col">
        <AppHeader name="Ohm's Law Calculator" nameAs="p" />
        <div className="flex-1">{children}</div>
        <AppFooter />
      </body>
    </html>
  );
}

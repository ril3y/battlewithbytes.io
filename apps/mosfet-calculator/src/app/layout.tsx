import type { Metadata } from "next";
import { AppFooter, AppHeader } from "@battlewithbytes/ui";
import { bwbFontClassName } from "@battlewithbytes/ui/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "MOSFET Calculator",
  description:
    "Interactive MOSFET calculator for N-channel and P-channel configurations. Calculate conduction states, voltages, currents, and power dissipation for electronic circuit design.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={bwbFontClassName}>
      <body className="flex min-h-screen flex-col">
        <AppHeader name="MOSFET Calculator" nameAs="p" />
        <div className="flex-1">{children}</div>
        <AppFooter />
      </body>
    </html>
  );
}

"use client";

import dynamic from "next/dynamic";
import Script from "next/script";
import { generateToolSchema } from "@/lib/utils/seo";
import { withBasePath } from "@battlewithbytes/utils";

const SerialTerminal = dynamic(() => import("@battlewithbytes/battleterm"), {
  ssr: false,
  loading: () => (
    <div className="flex h-dvh items-center justify-center bg-ground font-mono text-sm text-ink-muted">
      Loading terminal…
    </div>
  ),
});

export default function SerialTerminalPage() {
  const toolSchema = generateToolSchema(
    "BattleTerm - Browser Serial Terminal",
    "Free browser-based serial terminal for Arduino, ESP32, Raspberry Pi & embedded devices. Professional serial communication tool with ANSI colors, hex view, macros, and command history. No installation required.",
    "/",
  );

  return (
    <main className="h-dvh">
      <Script id="serial-terminal-schema" type="application/ld+json">
        {JSON.stringify(toolSchema)}
      </Script>

      <SerialTerminal isStandalone={true} logo={withBasePath("/battleterm.png")} />
    </main>
  );
}

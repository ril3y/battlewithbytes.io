/**
 * Help Modal Component
 * What the tool is, what changed, what it can do, and what it needs
 */

"use client";

import React from "react";
import { Button, Dialog } from "@battlewithbytes/ui";
import { VERSION, VERSION_DATE, CHANGELOG } from "./version";

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const features = [
  {
    category: "Core features",
    items: [
      "Web Serial API: no drivers needed",
      "Full ANSI color support",
      "Multiple view modes (ASCII, hex, mixed)",
      "Custom baud rates up to 921600",
      "Unicode support (UTF-8)",
    ],
  },
  {
    category: "Advanced features",
    items: [
      "Quick send macros",
      "Command history",
      "Save and export logs",
      "Timestamps and statistics",
      "Save configuration profiles",
      "Context menu (copy and paste)",
      "TX/RX activity indicators",
      "Line numbers (optional)",
    ],
  },
];

const tips = [
  "Right-click in the terminal for copy and paste",
  "The gear button opens the port and display settings",
  "The TX and RX lights in the status bar blink with traffic",
  "Turn on timestamps when debugging time-sensitive protocols",
  "The download button saves the session log",
];

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h3 className="mb-2 font-mono text-sm font-semibold text-ink">{title}</h3>
      {children}
    </section>
  );
}

function List({ items }: { items: readonly string[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm text-ink-muted marker:text-ink-faint">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export default function HelpModal({ isOpen, onClose }: HelpModalProps) {
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title="Help"
      description={`BattleTerm ${VERSION}, released ${VERSION_DATE}`}
      size="md"
      footer={
        <Button variant="primary" onClick={onClose}>
          Got it
        </Button>
      }
    >
      <div className="space-y-5">
        <Section title="About">
          <div className="space-y-2 text-sm text-ink-muted">
            <p>
              BattleTerm talks to serial devices straight from the browser
              through the Web Serial API. No drivers and nothing to install:
              connect and go.
            </p>
            <p>
              Use it to debug embedded systems, talk to microcontrollers
              (Arduino, ESP32 and others), test serial protocols, or reach
              anything that speaks UART.
            </p>
          </div>
        </Section>

        <p className="rounded-control border border-warn/40 bg-warn/10 px-3 py-2 text-sm text-ink">
          <span className="font-mono font-semibold text-warn">
            Browser support.
          </span>{" "}
          Web Serial works in Chrome, Edge and Opera. Firefox and Safari do not
          support it yet.
        </p>

        <Section title={`New in ${VERSION}`}>
          <List items={CHANGELOG[0].changes} />
        </Section>

        {features.map((section) => (
          <Section key={section.category} title={section.category}>
            <List items={section.items} />
          </Section>
        ))}

        <Section title="Tips">
          <List items={tips} />
        </Section>
      </div>
    </Dialog>
  );
}

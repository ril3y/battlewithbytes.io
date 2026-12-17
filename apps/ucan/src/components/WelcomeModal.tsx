"use client";

/**
 * Welcome Modal Component
 *
 * Displays information about the uCAN application to new users
 */

import React, { useState, useCallback } from "react";
import { Check } from "lucide-react";
import { Button, Checkbox, Dialog } from "@battlewithbytes/ui";

interface WelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const WELCOME_MODAL_STORAGE_KEY = "ucan-welcome-dismissed";

const FEATURES: { title: string; text: string }[] = [
  {
    title: "Real-time monitoring",
    text: "Capture and display CAN packets as they arrive",
  },
  {
    title: "Filtering & search",
    text: "Filter by CAN ID, direction, and more",
  },
  { title: "Packet transmission", text: "Send CAN messages to the bus" },
  {
    title: "Multiple views",
    text: "List, hex dump, and statistics views",
  },
  { title: "Export data", text: "Export captures as CSV or JSON" },
  { title: "No installation", text: "Runs entirely in your browser" },
];

export default function WelcomeModal({ isOpen, onClose }: WelcomeModalProps) {
  const [dontShowAgain, setDontShowAgain] = useState(false);

  const handleClose = useCallback(() => {
    if (dontShowAgain && typeof window !== "undefined") {
      localStorage.setItem(WELCOME_MODAL_STORAGE_KEY, "true");
    }
    onClose();
  }, [dontShowAgain, onClose]);

  return (
    <Dialog
      open={isOpen}
      onClose={handleClose}
      title="uCAN Monitor"
      description="Universal CAN packet analyzer"
      size="lg"
      footer={
        <>
          <Checkbox
            label="Don't show this again"
            checked={dontShowAgain}
            onChange={(e) => setDontShowAgain(e.target.checked)}
            className="mr-auto"
          />
          <Button variant="primary" onClick={handleClose}>
            OK
          </Button>
        </>
      }
    >
      <div className="space-y-6">
        <section>
          <h3 className="mb-2 font-mono text-sm font-semibold text-ink">
            What is uCAN?
          </h3>
          <p className="leading-relaxed text-ink-muted">
            uCAN is a browser-based CAN bus packet analyzer that works with
            USB-to-CAN hardware adapters. It provides a Wireshark-like interface
            for monitoring, analyzing, and transmitting CAN messages directly
            from your web browser using the Web Serial API.
          </p>
        </section>

        <section className="rounded-panel border border-info/40 bg-info/10 p-4">
          <h4 className="mb-2 font-mono text-sm font-semibold text-info">
            Demo mode active
          </h4>
          <p className="text-sm text-ink-muted">
            You&apos;re currently viewing demo data. To use uCAN with real
            hardware:
          </p>
          <ol className="ml-4 mt-2 list-decimal space-y-1 text-sm text-ink-muted">
            <li>Connect a USB-to-CAN adapter (e.g., SLCAN, CANable, etc.)</li>
            <li>Click the &quot;Connect to uCAN Device&quot; button</li>
            <li>Select your serial port from the browser prompt</li>
            <li>Start capturing CAN traffic!</li>
          </ol>
        </section>

        <section>
          <h3 className="mb-2 font-mono text-sm font-semibold text-ink">
            Key features
          </h3>
          <ul className="space-y-2 text-ink-muted">
            {FEATURES.map((feature) => (
              <li key={feature.title} className="flex items-start gap-2">
                <Check
                  aria-hidden="true"
                  className="mt-1 size-4 shrink-0 text-accent"
                />
                <span>
                  <strong className="font-semibold text-ink">
                    {feature.title}:
                  </strong>{" "}
                  {feature.text}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-panel border border-warn/40 bg-warn/10 p-4">
          <h4 className="mb-2 font-mono text-sm font-semibold text-warn">
            Browser compatibility
          </h4>
          <p className="text-sm text-ink-muted">
            uCAN requires the Web Serial API, which is supported in:
          </p>
          <ul className="ml-4 mt-2 space-y-1 text-sm text-ink-muted">
            <li>Chrome / Chromium 89+</li>
            <li>Microsoft Edge 89+</li>
            <li>Opera 76+</li>
          </ul>
          <p className="mt-2 text-xs text-ink-faint">
            Firefox and Safari do not currently support the Web Serial API.
          </p>
        </section>
      </div>
    </Dialog>
  );
}

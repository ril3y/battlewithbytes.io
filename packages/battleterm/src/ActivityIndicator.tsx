/**
 * Activity Indicator Component
 * Virtual TX/RX LEDs showing serial data transmission activity
 */

"use client";

import React, { useEffect, useState } from "react";

interface ActivityIndicatorProps {
  rxActive: boolean;
  txActive: boolean;
}

export default function ActivityIndicator({
  rxActive,
  txActive,
}: ActivityIndicatorProps) {
  const [rxBlink, setRxBlink] = useState(false);
  const [txBlink, setTxBlink] = useState(false);

  // RX blink effect
  useEffect(() => {
    if (rxActive) {
      setRxBlink(true);
      const timer = setTimeout(() => setRxBlink(false), 100);
      return () => clearTimeout(timer);
    }
  }, [rxActive]);

  // TX blink effect
  useEffect(() => {
    if (txActive) {
      setTxBlink(true);
      const timer = setTimeout(() => setTxBlink(false), 100);
      return () => clearTimeout(timer);
    }
  }, [txActive]);

  const led = (on: boolean, lit: string, dim: string) =>
    `size-2 rounded-full transition-colors duration-75 ${on ? lit : dim}`;

  return (
    <span className="flex items-center gap-2.5" aria-hidden="true">
      <span className="flex items-center gap-1.5">
        <span className={led(rxBlink, "bg-info", "bg-info/25")} />
        RX
      </span>
      <span className="flex items-center gap-1.5">
        <span className={led(txBlink, "bg-warn", "bg-warn/25")} />
        TX
      </span>
    </span>
  );
}

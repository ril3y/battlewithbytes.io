"use client";

import React from "react";
import { Button } from "@battlewithbytes/ui";

interface MosfetTypeSelectorProps {
  mosfetType: string;
  onTypeChange: (type: string) => void;
}

const TYPES = [
  { value: "n-channel", label: "N-channel" },
  { value: "p-channel", label: "P-channel" },
];

export default function MosfetTypeSelector({
  mosfetType,
  onTypeChange,
}: MosfetTypeSelectorProps) {
  return (
    <div role="group" aria-label="MOSFET type" className="flex gap-1">
      {TYPES.map(({ value, label }) => (
        <Button
          key={value}
          size="xs"
          variant="ghost"
          aria-pressed={mosfetType === value}
          onClick={() => onTypeChange(value)}
        >
          {label}
        </Button>
      ))}
    </div>
  );
}

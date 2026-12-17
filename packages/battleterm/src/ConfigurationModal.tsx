/**
 * Configuration Modal Component
 * Modal dialog for serial port configuration
 */

"use client";

import React from "react";
import { TriangleAlert } from "lucide-react";
import { Button, Dialog } from "@battlewithbytes/ui";
import ConfigurationPanel from "./ConfigurationPanel";
import type { SerialConfig, SendOptions } from "./serialTerminal.types";

interface ConfigurationModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: SerialConfig;
  onChange: (config: SerialConfig) => void;
  disabled: boolean;
  sendOptions: SendOptions;
  onSendOptionsChange: (options: SendOptions) => void;
  showTimestamps: boolean;
  onToggleTimestamps: () => void;
  showLineNumbers: boolean;
  onToggleLineNumbers: () => void;
}

export default function ConfigurationModal({
  isOpen,
  onClose,
  config,
  onChange,
  disabled,
  sendOptions,
  onSendOptionsChange,
  showTimestamps,
  onToggleTimestamps,
  showLineNumbers,
  onToggleLineNumbers,
}: ConfigurationModalProps) {
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title="Settings"
      description="Changes apply as you make them."
      size="lg"
      footer={
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      }
    >
      {disabled ? (
        <p
          role="status"
          className="mb-5 flex items-center gap-2 rounded-control border border-warn/40 bg-warn/10 px-3 py-2 font-mono text-xs text-warn"
        >
          <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
          Disconnect to change the serial port settings.
        </p>
      ) : null}
      <ConfigurationPanel
        config={config}
        onChange={onChange}
        disabled={disabled}
        sendOptions={sendOptions}
        onSendOptionsChange={onSendOptionsChange}
        showTimestamps={showTimestamps}
        onToggleTimestamps={onToggleTimestamps}
        showLineNumbers={showLineNumbers}
        onToggleLineNumbers={onToggleLineNumbers}
      />
    </Dialog>
  );
}

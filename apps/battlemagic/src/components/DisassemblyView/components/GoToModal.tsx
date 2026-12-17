"use client";

/**
 * Go To Address Modal Component
 *
 * A reusable modal for jumping to a specific address in the disassembly view.
 * Supports hex addresses, decimal values, and $pc relative syntax.
 */

import React from "react";
import { Button, Dialog, Field, Input } from "@battlewithbytes/ui";

export interface GoToModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (address: string) => void;
  goToAddress: string;
  setGoToAddress: (addr: string) => void;
  goToError: string | null;
  programCounter?: number;
}

export default function GoToModal({
  isOpen,
  onClose,
  onSubmit,
  goToAddress,
  setGoToAddress,
  goToError,
}: GoToModalProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      onSubmit(goToAddress);
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  const handleSubmitClick = () => {
    onSubmit(goToAddress);
  };

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title="Go to address"
      size="sm"
      footer={
        <>
          <Button size="sm" onClick={onClose}>
            Cancel (Esc)
          </Button>
          <Button variant="primary" size="sm" onClick={handleSubmitClick}>
            Go (Enter)
          </Button>
        </>
      }
    >
      <Field
        label="Enter address (hex, decimal, or $pc±offset)"
        error={goToError}
      >
        <Input
          type="text"
          value={goToAddress}
          onChange={(e) => setGoToAddress(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="0x20000000, $pc, $pc-0x10"
          data-autofocus
        />
      </Field>
    </Dialog>
  );
}

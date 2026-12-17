"use client";

import React from "react";
import { Button, Dialog } from "@battlewithbytes/ui";

interface FunctionRenameModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (newName: string) => void;
  address: number;
  currentName: string;
}

// Note: this modal is still a stub - it renders the current name and a Cancel
// button only. `onSubmit` and `address` stay on FunctionRenameModalProps
// (callers pass them) but are not destructured until the rename form lands.
export default function FunctionRenameModal({
  isOpen,
  onClose,
  currentName,
}: FunctionRenameModalProps) {
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title="Rename function"
      size="sm"
      footer={<Button onClick={onClose}>Cancel</Button>}
    >
      <p className="text-sm text-ink-muted">Current: {currentName}</p>
    </Dialog>
  );
}

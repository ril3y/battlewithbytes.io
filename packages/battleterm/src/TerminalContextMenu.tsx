/**
 * Terminal Context Menu Component
 * Right-click context menu for copy/paste/clear operations
 */

"use client";

import React, { useEffect } from "react";
import { ClipboardPaste, Copy, Eraser } from "lucide-react";
import { Menu, MenuItem, MenuSeparator } from "@battlewithbytes/ui";

interface MenuPosition {
  x: number;
  y: number;
}

interface TerminalContextMenuProps {
  position: MenuPosition | null;
  onClose: () => void;
  onCopy: () => void;
  onPaste: () => void;
  onClear: () => void;
  hasSelection: boolean;
}

export default function TerminalContextMenu({
  position,
  onClose,
  onCopy,
  onPaste,
  onClear,
  hasSelection,
}: TerminalContextMenuProps) {
  // Close on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = () => {
      onClose();
    };

    if (position) {
      window.addEventListener("click", handleClickOutside);
      return () => window.removeEventListener("click", handleClickOutside);
    }
  }, [position, onClose]);

  if (!position) return null;

  const handleMenuClick = (action: () => void) => {
    action();
    onClose();
  };

  return (
    <Menu
      className="fixed z-50"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <MenuItem
        icon={<Copy aria-hidden="true" />}
        shortcut="Ctrl+C"
        onClick={() => handleMenuClick(onCopy)}
        disabled={!hasSelection}
      >
        Copy
      </MenuItem>
      <MenuItem
        icon={<ClipboardPaste aria-hidden="true" />}
        shortcut="Ctrl+V"
        onClick={() => handleMenuClick(onPaste)}
      >
        Paste
      </MenuItem>
      <MenuSeparator />
      <MenuItem
        icon={<Eraser aria-hidden="true" />}
        tone="danger"
        onClick={() => handleMenuClick(onClear)}
      >
        Clear terminal
      </MenuItem>
    </Menu>
  );
}

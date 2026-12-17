"use client";

/**
 * Context Menu Component
 *
 * Right-click menu for CAN message actions
 * - Build rule from packet
 * - Filter by CAN ID
 */

import React, { useEffect, useRef } from "react";
import { Menu, MenuItem } from "@battlewithbytes/ui";

export interface ContextMenuOption {
  label: string;
  onClick: () => void;
  icon?: React.ReactNode;
}

interface ContextMenuProps {
  x: number;
  y: number;
  options: ContextMenuOption[];
  onClose: () => void;
}

export default function ContextMenu({
  x,
  y,
  options,
  onClose,
}: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [onClose]);

  return (
    <div
      ref={menuRef}
      className="fixed z-50"
      style={{ left: `${x}px`, top: `${y}px` }}
    >
      <Menu aria-label="Message actions">
        {options.map((option, index) => (
          <MenuItem
            key={index}
            icon={option.icon}
            onClick={() => {
              option.onClick();
              onClose();
            }}
          >
            {option.label}
          </MenuItem>
        ))}
      </Menu>
    </div>
  );
}

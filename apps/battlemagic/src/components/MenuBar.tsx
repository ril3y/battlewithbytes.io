"use client";

/**
 * MenuBar Component
 *
 * Professional menu bar with File, View, Debug, Tools, Help menus
 * IDA Pro / VS Code-inspired design with streamlined layout
 */

import React, { useState, useRef, useEffect } from "react";
import { Check, Circle } from "lucide-react";
import {
  Button,
  Dialog,
  Menu,
  MenuItem,
  MenuSeparator,
  versionDetail,
} from "@battlewithbytes/ui";
import { ConnectionState } from "../lib/gdb/types";

interface MenuBarProps {
  onNewProject?: () => void;
  onSaveProject?: () => void;
  onExportProject?: () => void;
  onLoadProject?: (file: File) => void;
  onDisconnect?: () => void;
  onViewToggle?: (view: string) => void;
  onToolSelect?: (tool: string) => void;
  activeView?: string;
  isConnected?: boolean;
  isAttached?: boolean;
  visiblePanels?: {
    console: boolean;
    registers: boolean;
    stack: boolean;
    memory: boolean;
  };
  onPanelToggle?: (panel: "registers" | "stack" | "memory" | "console") => void;
  onExportDatabase?: () => void;
  onImportDatabase?: (file: File) => void;
  onReAnalyze?: () => void;
  gdbState?: ConnectionState;
  uartConnected?: boolean;
  onConnectGdb?: () => void;
  onDisconnectGdb?: () => void;
  onConnectUart?: () => void;
  onDisconnectUart?: () => void;
  hasCachedFirmware?: boolean;
}

type MenuKey = "file" | "view" | "debug" | "tools" | "help" | null;

export default function MenuBar({
  onNewProject,
  onSaveProject,
  onExportProject,
  onLoadProject,
  onDisconnect,
  onViewToggle,
  onToolSelect,
  activeView = "debugger",
  isConnected = false,
  isAttached = false,
  visiblePanels = { console: true, registers: true, stack: true, memory: true },
  onPanelToggle,
  onExportDatabase,
  onImportDatabase,
  onReAnalyze,
  gdbState = ConnectionState.DISCONNECTED,
  uartConnected = false,
  onConnectGdb,
  onDisconnectGdb,
  onConnectUart,
  onDisconnectUart,
  hasCachedFirmware = false,
}: MenuBarProps) {
  const [openMenu, setOpenMenu] = useState<MenuKey>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };

    if (openMenu) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [openMenu]);

  const handleMenuClick = (menu: MenuKey) => {
    setOpenMenu(openMenu === menu ? null : menu);
  };

  const handleMenuItemClick = (action: () => void) => {
    action();
    setOpenMenu(null);
  };

  const handleFileInputChange = (e: Event) => {
    const target = e.target as HTMLInputElement;
    const file = target.files?.[0];
    if (file && onLoadProject) {
      onLoadProject(file);
    }
    setOpenMenu(null);
  };

  // Helper to get connection status indicator
  const getStatusColor = (state: ConnectionState) => {
    switch (state) {
      case ConnectionState.CONNECTED:
      case ConnectionState.ATTACHED:
        return "text-accent";
      case ConnectionState.CONNECTING:
        return "text-warn";
      default:
        return "text-ink-faint";
    }
  };

  const getUartStatusColor = () => {
    return uartConnected ? "text-accent" : "text-ink-faint";
  };

  const trigger = (
    key: Exclude<MenuKey, null>,
    label: string,
    disabled = false,
  ) => (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => handleMenuClick(key)}
      disabled={disabled}
      aria-haspopup="menu"
      aria-expanded={openMenu === key}
      data-menu-trigger={key}
      className={openMenu === key ? "bg-surface-2 text-ink" : undefined}
    >
      {label}
    </Button>
  );

  // Focus moves into the menu when it opens; Escape closes it and hands
  // focus back to the button that opened it.
  const dropdown = (children: React.ReactNode) => (
    <Menu
      focusFirst
      onClose={() => {
        const opener = document.querySelector<HTMLElement>(
          `[data-menu-trigger="${openMenu}"]`,
        );
        setOpenMenu(null);
        opener?.focus();
      }}
      className="absolute left-0 top-full z-50 mt-1"
    >
      {children}
    </Menu>
  );

  const pick = (action?: () => void) => () =>
    handleMenuItemClick(() => action?.());

  const viewItem = (view: string, label: string) => (
    <MenuItem
      onClick={pick(() => onViewToggle?.(view))}
      icon={
        activeView === view ? (
          <Check aria-hidden="true" className="text-accent" />
        ) : (
          <span aria-hidden="true" className="size-3.5" />
        )
      }
    >
      {label}
    </MenuItem>
  );

  const panelItem = (
    panel: "console" | "registers" | "stack" | "memory",
    label: string,
  ) => (
    <MenuItem
      role="menuitemcheckbox"
      aria-checked={visiblePanels[panel]}
      onClick={pick(() => onPanelToggle?.(panel))}
      icon={
        visiblePanels[panel] ? (
          <Check aria-hidden="true" className="text-accent" />
        ) : (
          <span aria-hidden="true" className="size-3.5" />
        )
      }
    >
      {label}
    </MenuItem>
  );

  const connectionTitle =
    gdbState === ConnectionState.DISCONNECTED
      ? "Connect to GDB"
      : gdbState === ConnectionState.CONNECTING
        ? "Connecting to GDB..."
        : gdbState === ConnectionState.CONNECTED
          ? "Connected to GDB"
          : "Attached to target";

  return (
    <div
      ref={menuRef}
      className="relative z-50 flex h-11 items-center border-b border-line bg-surface px-2 font-mono text-sm"
    >
      <div className="flex items-center gap-0.5">
        {/* File Menu */}
        <div className="relative">
          {trigger("file", "File")}
          {openMenu === "file" &&
            dropdown(
              <>
                <MenuItem shortcut="Ctrl+N" onClick={pick(onNewProject)}>
                  New project
                </MenuItem>
                <MenuItem
                  shortcut="Ctrl+O"
                  onClick={() => {
                    const input = document.createElement("input");
                    input.type = "file";
                    input.accept = ".bmproj";
                    input.onchange = handleFileInputChange;
                    input.click();
                  }}
                >
                  Load project
                </MenuItem>
                <MenuItem shortcut="Ctrl+S" onClick={pick(onSaveProject)}>
                  Save project
                </MenuItem>
                <MenuItem onClick={pick(onExportProject)}>
                  Export project (.bmproj)
                </MenuItem>
                <MenuSeparator />
                <MenuItem onClick={pick(onExportDatabase)}>
                  Export analysis (.mdb)
                </MenuItem>
                <MenuItem
                  onClick={() => {
                    const input = document.createElement("input");
                    input.type = "file";
                    input.accept = ".mdb";
                    input.onchange = (e) => {
                      const target = e.target as HTMLInputElement;
                      const file = target.files?.[0];
                      if (file && onImportDatabase) {
                        onImportDatabase(file);
                      }
                      setOpenMenu(null);
                    };
                    input.click();
                  }}
                >
                  Import analysis (.mdb)
                </MenuItem>
                <MenuSeparator />
                <MenuItem onClick={pick(onDisconnect)} disabled={!isConnected}>
                  Disconnect
                </MenuItem>
                <MenuSeparator />
                <MenuItem
                  onClick={pick(() => {
                    window.location.href = "/tools";
                  })}
                >
                  Exit to tools
                </MenuItem>
              </>,
            )}
        </div>

        {/* View Menu */}
        <div className="relative">
          {trigger("view", "View")}
          {openMenu === "view" &&
            dropdown(
              <>
                {viewItem("debugger", "Debugger view")}
                {viewItem("memory", "Memory view")}
                {viewItem("analysis", "Analysis")}
                {viewItem("vector-table", "Vector table")}
                <MenuSeparator />
                <div className="px-3 py-1 text-[11px] text-ink-faint">
                  Panels
                </div>
                {panelItem("console", "Console")}
                {panelItem("registers", "Registers")}
                {panelItem("stack", "Stack")}
                {panelItem("memory", "Memory")}
              </>,
            )}
        </div>

        {/* Debug Menu */}
        <div className="relative">
          {trigger("debug", "Debug", !isAttached)}
          {openMenu === "debug" &&
            dropdown(
              <>
                {/* Not wired to the debugger yet: the commands are the
                    buttons in the GDB panel. Listed with their real keys. */}
                <MenuItem disabled shortcut="F5">
                  Continue
                </MenuItem>
                <MenuItem disabled shortcut="F6">
                  Pause
                </MenuItem>
                <MenuSeparator />
                <MenuItem disabled shortcut="F11">
                  Step into
                </MenuItem>
                <MenuItem disabled shortcut="F10">
                  Step over
                </MenuItem>
                <MenuItem disabled shortcut="Shift+F11">
                  Step out
                </MenuItem>
                <MenuSeparator />
                <MenuItem disabled>Reset</MenuItem>
                <MenuItem disabled shortcut="Ctrl+Shift+F5">
                  Restart
                </MenuItem>
              </>,
            )}
        </div>

        {/* Tools Menu */}
        <div className="relative">
          {trigger("tools", "Tools")}
          {openMenu === "tools" &&
            dropdown(
              <>
                <MenuItem onClick={pick(() => onToolSelect?.("flash"))}>
                  Flash programmer
                </MenuItem>
                <MenuItem onClick={pick(() => onToolSelect?.("firmware-dump"))}>
                  Firmware dump & analysis
                </MenuItem>
                <MenuItem onClick={pick(() => onToolSelect?.("memorymap"))}>
                  Memory map viewer
                </MenuItem>
                <MenuSeparator />
                <MenuItem onClick={pick(() => onToolSelect?.("breakpoints"))}>
                  Breakpoints manager
                </MenuItem>
                <MenuItem onClick={pick(() => onToolSelect?.("swo"))}>
                  SWO viewer
                </MenuItem>
                <MenuSeparator />
                <MenuItem onClick={pick(() => onToolSelect?.("analysis"))}>
                  Binary analysis
                </MenuItem>
                <MenuItem onClick={pick(() => onToolSelect?.("xrefs"))}>
                  Cross-references
                </MenuItem>
                <MenuItem
                  onClick={pick(onReAnalyze)}
                  disabled={!hasCachedFirmware}
                  title={
                    hasCachedFirmware
                      ? "Re-analyze cached firmware (preserves comments and renames)"
                      : "No cached firmware available"
                  }
                >
                  Re-analyze firmware
                </MenuItem>
                <MenuSeparator />
                <MenuItem onClick={pick(() => onToolSelect?.("chip-settings"))}>
                  Chip database
                </MenuItem>
              </>,
            )}
        </div>

        {/* Help Menu */}
        <div className="relative">
          {trigger("help", "Help")}
          {openMenu === "help" &&
            dropdown(
              <>
                <MenuItem disabled>Documentation</MenuItem>
                <MenuItem disabled>Keyboard shortcuts</MenuItem>
                <MenuSeparator />
                <MenuItem
                  onClick={pick(() => {
                    setAboutOpen(true);
                  })}
                >
                  About BattleMagic
                </MenuItem>
              </>,
            )}
        </div>
      </div>

      <div className="flex-1" />

      {/* Connection Controls */}
      <div className="flex items-center gap-1 border-l border-line pl-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            if (gdbState === ConnectionState.DISCONNECTED) {
              onConnectGdb?.();
            } else {
              onDisconnectGdb?.();
            }
          }}
          title={connectionTitle}
        >
          GDB
          <Circle
            aria-hidden="true"
            className={`fill-current ${getStatusColor(gdbState)}`}
          />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            if (uartConnected) {
              onDisconnectUart?.();
            } else {
              onConnectUart?.();
            }
          }}
          title={uartConnected ? "UART Connected" : "Connect UART"}
        >
          UART
          <Circle
            aria-hidden="true"
            className={`fill-current ${getUartStatusColor()}`}
          />
        </Button>
      </div>

      <Dialog
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
        title="About BattleMagic"
        size="sm"
        footer={<Button onClick={() => setAboutOpen(false)}>Close</Button>}
      >
        <p className="text-sm text-ink-muted">
          Firmware analysis, disassembly and GDB debugging in the browser.
        </p>
        <p className="mt-3 font-mono text-xs text-ink-faint">
          {versionDetail()}
        </p>
      </Dialog>
    </div>
  );
}

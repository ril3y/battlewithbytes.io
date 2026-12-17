"use client";

/**
 * Vector Table Panel Component
 *
 * Professional IDA Pro-inspired vector table visualization
 * Displays ARM Cortex-M vector table with interrupt handlers
 *
 * Features:
 * - Table view with vector number, handler name, address, and validity
 * - Color-coded validity status
 * - Click handler to jump to disassembly
 * - Right-click context menu for renaming handlers
 * - CSV/JSON export functionality
 * - Statistics summary
 */

import React, { useState, useCallback, useMemo, useEffect } from "react";
import {
  Button,
  Dialog,
  Field,
  Input,
  Menu,
  MenuItem,
} from "@battlewithbytes/ui";
import { useAnalysis } from "../lib/context/AnalysisContext";
import type { VectorTableEntry } from "../lib/wasmAnalyzer";
import { getStandardVectorName } from "../lib/utils/vectorTableUtils";
import {
  Table,
  CheckCircle,
  XCircle,
  MinusCircle,
  Download,
  Edit2,
  ExternalLink,
  BarChart3,
  FileText,
  Play,
} from "lucide-react";

interface VectorTablePanelProps {
  onNavigateToAddress?: (address: number) => void;
}

/**
 * Format address as hex string
 */
function formatAddress(address: number): string {
  return `0x${address.toString(16).toUpperCase().padStart(8, "0")}`;
}

/**
 * Get validity status icon and color
 */
function getValidityDisplay(entry: VectorTableEntry): {
  icon: React.ReactNode;
  color: string;
  label: string;
} {
  // Check for invalid patterns
  if (entry.handler_address === 0x00000000) {
    return {
      icon: <MinusCircle className="w-3 h-3" />,
      color: "text-ink-faint",
      label: "NULL",
    };
  }
  if (entry.handler_address === 0xffffffff) {
    return {
      icon: <XCircle className="w-3 h-3" />,
      color: "text-danger",
      label: "ERASED",
    };
  }
  if (entry.is_valid) {
    return {
      icon: <CheckCircle className="w-3 h-3" />,
      color: "text-accent",
      label: "VALID",
    };
  }
  return {
    icon: <XCircle className="w-3 h-3" />,
    color: "text-warn",
    label: "INVALID",
  };
}

// getStandardVectorName is now imported from vectorTableUtils

/**
 * Rename Handler Modal Component
 */
function RenameHandlerModal({
  entry,
  onClose,
  onRename,
}: {
  entry: VectorTableEntry;
  onClose: () => void;
  onRename: (vectorNum: number, newName: string) => void;
}) {
  const [newName, setNewName] = useState(entry.handler_name);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (newName.trim()) {
        onRename(entry.vector_number, newName.trim());
        onClose();
      }
    },
    [newName, entry.vector_number, onRename, onClose],
  );

  return (
    <Dialog
      open
      onClose={onClose}
      title="Rename vector handler"
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="rename-vector-handler">
            Rename
          </Button>
        </>
      }
    >
      <form id="rename-vector-handler" onSubmit={handleSubmit}>
        <Field
          label={`Vector #${entry.vector_number} - ${formatAddress(entry.handler_address)}`}
        >
          <Input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Handler name"
            data-autofocus
          />
        </Field>
      </form>
    </Dialog>
  );
}

export default function VectorTablePanel({
  onNavigateToAddress,
}: VectorTablePanelProps) {
  const { getVectorTable, renameVectorHandler, isAnalyzed } = useAnalysis();
  const [renameModalEntry, setRenameModalEntry] =
    useState<VectorTableEntry | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    entry: VectorTableEntry;
  } | null>(null);

  // Get vector table from context
  const vectorTable = useMemo(() => getVectorTable(), [getVectorTable]);

  // Calculate statistics
  const stats = useMemo(() => {
    const validEntries = vectorTable.filter(
      (e) => e.is_valid && e.handler_address !== 0,
    );
    const invalidNull = vectorTable.filter(
      (e) => e.handler_address === 0x00000000,
    ).length;
    const invalidErased = vectorTable.filter(
      (e) => e.handler_address === 0xffffffff,
    ).length;
    const customNames = vectorTable.filter(
      (e) => e.handler_name !== getStandardVectorName(e.vector_number),
    ).length;

    return {
      total: vectorTable.length,
      valid: validEntries.length,
      invalidNull,
      invalidErased,
      customNames,
    };
  }, [vectorTable]);

  // Handle row click - navigate to handler
  const handleRowClick = useCallback(
    (entry: VectorTableEntry) => {
      if (
        entry.is_valid &&
        entry.handler_address !== 0 &&
        onNavigateToAddress
      ) {
        // Clear Thumb bit (LSB) for ARM addresses
        const address = entry.handler_address & 0xfffffffe;
        onNavigateToAddress(address);
      }
    },
    [onNavigateToAddress],
  );

  // Handle right-click - show context menu
  const handleContextMenu = useCallback(
    (e: React.MouseEvent, entry: VectorTableEntry) => {
      e.preventDefault();
      setContextMenu({
        x: e.clientX,
        y: e.clientY,
        entry,
      });
    },
    [],
  );

  // Close context menu
  const closeContextMenu = useCallback(() => {
    setContextMenu(null);
  }, []);

  // Handle rename
  const handleRename = useCallback(
    (vectorNum: number, newName: string) => {
      renameVectorHandler(vectorNum, newName);
    },
    [renameVectorHandler],
  );

  // Export to CSV
  const handleExportCSV = useCallback(() => {
    const headers = ["Vector #", "Handler Name", "Address", "Valid"];
    const rows = vectorTable.map((entry) => [
      entry.vector_number.toString(),
      entry.handler_name,
      formatAddress(entry.handler_address),
      entry.is_valid ? "Yes" : "No",
    ]);

    const csv = [headers, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vector_table.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [vectorTable]);

  // Export to JSON
  const handleExportJSON = useCallback(() => {
    const json = JSON.stringify(vectorTable, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vector_table.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [vectorTable]);

  // Close context menu on click outside
  useEffect(() => {
    if (contextMenu) {
      const handleClick = () => closeContextMenu();
      document.addEventListener("click", handleClick);
      return () => document.removeEventListener("click", handleClick);
    }
  }, [contextMenu, closeContextMenu]);

  if (!isAnalyzed()) {
    return (
      <div className="h-full flex flex-col bg-ground text-ink">
        <div className="flex items-center justify-between p-3 border-b border-line">
          <h2 className="text-sm font-bold text-info">VECTOR TABLE</h2>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center text-ink-muted text-sm">
            <Table className="w-12 h-12 mx-auto mb-3 text-ink-faint" />
            <p>No analysis data available</p>
            <p className="text-xs mt-2">Run analysis to detect vector table</p>
          </div>
        </div>
      </div>
    );
  }

  if (vectorTable.length === 0) {
    return (
      <div className="h-full flex flex-col bg-ground text-ink">
        <div className="flex items-center justify-between p-3 border-b border-line">
          <h2 className="text-sm font-bold text-info">VECTOR TABLE</h2>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center text-ink-muted text-sm">
            <Table className="w-12 h-12 mx-auto mb-3 text-ink-faint" />
            <p>No vector table detected</p>
            <p className="text-xs mt-2">Vector table not found in firmware</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-ground text-ink">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-line">
        <h2 className="text-sm font-bold text-info">VECTOR TABLE</h2>
        <div className="flex items-center gap-2">
          <Button
            size="xs"
            onClick={handleExportCSV}
            title="Export to CSV"
            icon={<FileText aria-hidden="true" />}
          >
            CSV
          </Button>
          <Button
            size="xs"
            onClick={handleExportJSON}
            title="Export to JSON"
            icon={<Download aria-hidden="true" />}
          >
            JSON
          </Button>
        </div>
      </div>

      {/* Statistics Summary */}
      <div className="p-3 bg-surface border-b border-line">
        <div className="flex items-center gap-2 mb-2">
          <BarChart3 className="w-4 h-4 text-info" />
          <h3 className="text-xs font-bold text-info">Vector Table Summary</h3>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs font-mono">
          <div className="flex justify-between">
            <span className="text-ink-muted">Total entries:</span>
            <span className="text-info">{stats.total}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-muted">Valid handlers:</span>
            <span className="text-accent">
              {stats.valid}/{stats.total}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-muted">NULL (0x00):</span>
            <span className="text-ink-faint">{stats.invalidNull}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-muted">Erased (0xFF):</span>
            <span className="text-danger">{stats.invalidErased}</span>
          </div>
          <div className="flex justify-between col-span-2">
            <span className="text-ink-muted">Custom names:</span>
            <span className="text-warn">{stats.customNames}</span>
          </div>
        </div>
      </div>

      {/* Vector Table */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-xs font-mono">
          <thead className="bg-surface sticky top-0 z-10 border-b border-line">
            <tr>
              <th className="px-3 py-2 text-left text-ink-muted font-bold">
                Vec#
              </th>
              <th className="px-3 py-2 text-left text-ink-muted font-bold">
                Handler Name
              </th>
              <th className="px-3 py-2 text-left text-ink-muted font-bold">
                Address
              </th>
              <th className="px-3 py-2 text-center text-ink-muted font-bold">
                Valid
              </th>
            </tr>
          </thead>
          <tbody>
            {vectorTable.map((entry) => {
              const validity = getValidityDisplay(entry);
              const isClickable = entry.is_valid && entry.handler_address !== 0;
              const isResetVector = entry.vector_number === 1;

              return (
                <tr
                  key={entry.vector_number}
                  className={`border-b border-line hover:bg-surface-2/50 transition-colors ${
                    isClickable ? "cursor-pointer" : "cursor-default"
                  } ${isResetVector ? "bg-info/10" : ""}`}
                  onClick={() => handleRowClick(entry)}
                  onContextMenu={(e) => handleContextMenu(e, entry)}
                  title={
                    isResetVector ? "Reset Vector - Entry Point" : undefined
                  }
                >
                  <td className="px-3 py-2 text-ink-muted">
                    {isResetVector && (
                      <Play
                        aria-hidden="true"
                        className="mr-1 inline size-3 text-info"
                      />
                    )}
                    {entry.vector_number}
                  </td>
                  <td className="px-3 py-2 text-info">
                    {entry.handler_name}
                    {isResetVector && (
                      <span
                        className="ml-2 text-xs text-info font-bold"
                        title="Entry point from vector table"
                      >
                        [ENTRY]
                      </span>
                    )}
                  </td>
                  <td
                    className={`px-3 py-2 ${
                      isClickable
                        ? "text-info hover:underline"
                        : "text-ink-faint"
                    }`}
                  >
                    {formatAddress(entry.handler_address)}
                  </td>
                  <td className="px-3 py-2 text-center">
                    <div
                      className={`flex items-center justify-center gap-1 ${validity.color}`}
                    >
                      {validity.icon}
                      <span className="text-xs">{validity.label}</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Status Bar */}
      <div className="px-3 py-2 border-t border-line bg-surface">
        <div className="flex items-center justify-between text-xs text-ink-muted font-mono">
          <span>{stats.total} vector entries</span>
          <span>
            {stats.valid} valid, {stats.invalidNull + stats.invalidErased}{" "}
            invalid
          </span>
        </div>
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <Menu
          aria-label="Vector actions"
          className="fixed z-50"
          style={{ left: contextMenu.x, top: contextMenu.y }}
        >
          <MenuItem
            onClick={() => {
              handleRowClick(contextMenu.entry);
              closeContextMenu();
            }}
            disabled={
              !contextMenu.entry.is_valid ||
              contextMenu.entry.handler_address === 0
            }
            icon={<ExternalLink aria-hidden="true" />}
          >
            Go to handler
          </MenuItem>
          <MenuItem
            onClick={() => {
              setRenameModalEntry(contextMenu.entry);
              closeContextMenu();
            }}
            icon={<Edit2 aria-hidden="true" />}
          >
            Rename handler
          </MenuItem>
        </Menu>
      )}

      {/* Rename Modal */}
      {renameModalEntry && (
        <RenameHandlerModal
          entry={renameModalEntry}
          onClose={() => setRenameModalEntry(null)}
          onRename={handleRename}
        />
      )}
    </div>
  );
}

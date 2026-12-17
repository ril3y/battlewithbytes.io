"use client";

import React, { useState, useEffect, useId } from "react";
import { Copy, Download, Plus, Upload } from "lucide-react";
import {
  Badge,
  Button,
  Checkbox,
  Dialog,
  Field,
  Input,
  Menu,
  MenuItem,
  MenuSeparator,
  Select,
  Textarea,
} from "@battlewithbytes/ui";
import {
  getChipDatabase,
  type ChipDefinition,
} from "../lib/chips/ChipDatabase";

interface ChipDatabaseSettingsProps {
  onClose?: () => void;
}

export function ChipDatabaseSettings({ onClose }: ChipDatabaseSettingsProps) {
  const [chips, setChips] = useState<ChipDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [showCustomOnly, setShowCustomOnly] = useState(false);
  const [editingChip, setEditingChip] = useState<ChipDefinition | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [importExportMode, setImportExportMode] = useState<
    "none" | "import" | "export"
  >("none");
  const [importJson, setImportJson] = useState("");
  const [exportJson, setExportJson] = useState("");
  const [selectedChip, setSelectedChip] = useState<ChipDefinition | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    chip: ChipDefinition;
  } | null>(null);

  useEffect(() => {
    loadChips();
  }, []);

  const loadChips = async () => {
    setLoading(true);
    try {
      const chipDb = getChipDatabase();
      await chipDb.ready();
      const allChips = chipDb.getAllChips();
      setChips(allChips);
    } catch (error) {
      console.error("[ChipDatabaseSettings] Failed to load chips:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (family: string) => {
    if (!confirm(`Delete custom chip "${family}"?`)) return;

    try {
      const chipDb = getChipDatabase();
      await chipDb.deleteCustomChip(family);
      await loadChips();
    } catch (error) {
      alert(
        `Failed to delete chip: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  const handleExport = async () => {
    try {
      const chipDb = getChipDatabase();
      const json = await chipDb.exportCustomChips();
      setExportJson(json);
      setImportExportMode("export");
    } catch (error) {
      alert(
        `Export failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  const handleImport = async () => {
    try {
      const chipDb = getChipDatabase();
      const count = await chipDb.importCustomChips(importJson);
      alert(`Successfully imported ${count} chip(s)`);
      setImportJson("");
      setImportExportMode("none");
      await loadChips();
    } catch (error) {
      alert(
        `Import failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  const handleClone = async (chip: ChipDefinition) => {
    const newFamily = prompt(
      `Enter name for cloned chip (original: ${chip.family}):`,
    );
    if (!newFamily?.trim()) return;

    const clonedChip: ChipDefinition = {
      ...chip,
      family: newFamily.trim(),
      isCustom: undefined, // Will be set by addCustomChip
    };

    setEditingChip(clonedChip);
    setContextMenu(null);
  };

  // Close context menu when clicking outside
  useEffect(() => {
    const handleClickOutside = () => setContextMenu(null);
    if (contextMenu) {
      document.addEventListener("click", handleClickOutside);
      return () => document.removeEventListener("click", handleClickOutside);
    }
  }, [contextMenu]);

  const filteredChips = chips.filter((chip) => {
    if (showCustomOnly && !chip.isCustom) return false;
    if (!filter) return true;
    const searchTerm = filter.toLowerCase();
    return (
      chip.family.toLowerCase().includes(searchTerm) ||
      chip.manufacturer.toLowerCase().includes(searchTerm) ||
      chip.architecture.toLowerCase().includes(searchTerm) ||
      chip.description.toLowerCase().includes(searchTerm)
    );
  });

  const customCount = chips.filter((c) => c.isCustom).length;
  const builtInCount = chips.length - customCount;

  return (
    <div className="flex flex-col h-full bg-surface text-ink">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-line">
        <div>
          <h2 className="font-mono text-base font-semibold">
            Chip database settings
          </h2>
          <p className="text-sm text-ink-muted">
            {builtInCount} built-in, {customCount} custom
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="primary"
            size="sm"
            icon={<Plus aria-hidden="true" />}
            onClick={() => setShowAddModal(true)}
          >
            Add custom chip
          </Button>
          <Button
            size="sm"
            icon={<Upload aria-hidden="true" />}
            onClick={() => setImportExportMode("import")}
          >
            Import
          </Button>
          <Button
            size="sm"
            icon={<Download aria-hidden="true" />}
            onClick={handleExport}
          >
            Export
          </Button>
          {onClose && (
            <Button size="sm" onClick={onClose}>
              Close
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4 p-4 border-b border-line">
        <Input
          type="text"
          aria-label="Search chips"
          placeholder="Search chips..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="flex-1"
        />
        <Checkbox
          label="Custom only"
          checked={showCustomOnly}
          onChange={(e) => setShowCustomOnly(e.target.checked)}
        />
      </div>

      {/* Chip Table */}
      <div className="flex-1 overflow-auto">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-ink-muted">Loading chips...</div>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-surface-2 border-b border-line">
              <tr>
                <th className="px-4 py-2 text-left font-medium">Family</th>
                <th className="px-4 py-2 text-left font-medium">
                  Manufacturer
                </th>
                <th className="px-4 py-2 text-left font-medium">
                  Architecture
                </th>
                <th className="px-4 py-2 text-left font-medium">Flash base</th>
                <th className="px-4 py-2 text-left font-medium">RAM base</th>
                <th className="px-4 py-2 text-left font-medium">Type</th>
                <th className="px-4 py-2 text-left font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredChips.map((chip) => (
                <tr
                  key={chip.family}
                  onClick={() => setSelectedChip(chip)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setContextMenu({ x: e.clientX, y: e.clientY, chip });
                  }}
                  className={`border-b border-line hover:bg-surface-2 cursor-pointer transition-colors ${
                    selectedChip?.family === chip.family ? "bg-surface-3" : ""
                  }`}
                >
                  <td className="px-4 py-2 font-mono">{chip.family}</td>
                  <td className="px-4 py-2">{chip.manufacturer}</td>
                  <td className="px-4 py-2">{chip.architecture}</td>
                  <td className="px-4 py-2 font-mono text-xs">
                    {chip.flashBase}
                  </td>
                  <td className="px-4 py-2 font-mono text-xs">
                    {chip.ramBase}
                  </td>
                  <td className="px-4 py-2">
                    {chip.isCustom ? (
                      <Badge tone="info">Custom</Badge>
                    ) : (
                      <Badge>Built-in</Badge>
                    )}
                  </td>
                  <td className="px-4 py-2">
                    {chip.isCustom ? (
                      <div className="flex gap-2">
                        <Button
                          size="xs"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingChip(chip);
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          size="xs"
                          variant="danger"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(chip.family);
                          }}
                        >
                          Delete
                        </Button>
                      </div>
                    ) : (
                      <span className="text-ink-faint text-xs">Read-only</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add/Edit Modal */}
      {(showAddModal || editingChip) && (
        <ChipEditorModal
          chip={editingChip}
          onClose={() => {
            setShowAddModal(false);
            setEditingChip(null);
          }}
          onSave={async () => {
            setShowAddModal(false);
            setEditingChip(null);
            await loadChips();
          }}
        />
      )}

      {/* Import/Export Modal */}
      <Dialog
        open={importExportMode !== "none"}
        onClose={() => {
          setImportExportMode("none");
          setImportJson("");
          setExportJson("");
        }}
        title={
          importExportMode === "import"
            ? "Import custom chips"
            : "Export custom chips"
        }
        size="lg"
        footer={
          <>
            <Button
              onClick={() => {
                setImportExportMode("none");
                setImportJson("");
                setExportJson("");
              }}
            >
              Close
            </Button>
            {importExportMode === "import" ? (
              <Button variant="primary" onClick={handleImport}>
                Import
              </Button>
            ) : (
              <Button
                variant="primary"
                icon={<Copy aria-hidden="true" />}
                onClick={() => {
                  navigator.clipboard.writeText(exportJson);
                  alert("Copied to clipboard!");
                }}
              >
                Copy to clipboard
              </Button>
            )}
          </>
        }
      >
        <Textarea
          aria-label={
            importExportMode === "import"
              ? "Chips JSON to import"
              : "Chips JSON"
          }
          value={importExportMode === "import" ? importJson : exportJson}
          onChange={(e) =>
            importExportMode === "import" && setImportJson(e.target.value)
          }
          readOnly={importExportMode === "export"}
          placeholder={
            importExportMode === "import" ? "Paste JSON here..." : ""
          }
          controlSize="sm"
          className="h-64 resize-none"
        />
      </Dialog>

      {/* Context Menu */}
      {contextMenu && (
        <Menu
          className="fixed z-50"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <MenuItem
            onClick={() => {
              setSelectedChip(contextMenu.chip);
              setContextMenu(null);
            }}
          >
            View details
          </MenuItem>
          <MenuItem onClick={() => handleClone(contextMenu.chip)}>
            Clone chip
          </MenuItem>
          {contextMenu.chip.isCustom && (
            <>
              <MenuSeparator />
              <MenuItem
                onClick={() => {
                  setEditingChip(contextMenu.chip);
                  setContextMenu(null);
                }}
              >
                Edit chip
              </MenuItem>
              <MenuItem
                tone="danger"
                onClick={() => {
                  handleDelete(contextMenu.chip.family);
                  setContextMenu(null);
                }}
              >
                Delete chip
              </MenuItem>
            </>
          )}
        </Menu>
      )}

      {/* Chip Details Panel */}
      <Dialog
        open={!!selectedChip}
        onClose={() => setSelectedChip(null)}
        title={selectedChip?.family ?? ""}
        description={selectedChip?.description}
        size="lg"
        footer={
          selectedChip ? (
            <>
              <Button onClick={() => setSelectedChip(null)}>Close</Button>
              {selectedChip.isCustom && (
                <Button
                  onClick={() => {
                    setEditingChip(selectedChip);
                    setSelectedChip(null);
                  }}
                >
                  Edit chip
                </Button>
              )}
              <Button
                variant="primary"
                onClick={() => handleClone(selectedChip)}
              >
                Clone chip
              </Button>
            </>
          ) : null
        }
      >
        {selectedChip && (
          <div className="grid grid-cols-2 gap-6">
            {/* Basic Info */}
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-info uppercase tracking-wide">
                Basic information
              </h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-ink-muted">Manufacturer:</span>
                  <span className="font-medium">
                    {selectedChip.manufacturer}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Architecture:</span>
                  <span className="font-medium">
                    {selectedChip.architecture}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Decoder support:</span>
                  <span
                    className={
                      selectedChip.supported ? "text-accent" : "text-warn"
                    }
                  >
                    {selectedChip.supported ? "Yes" : "No"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Type:</span>
                  {selectedChip.isCustom ? (
                    <Badge tone="info">Custom</Badge>
                  ) : (
                    <Badge>Built-in</Badge>
                  )}
                </div>
              </div>
            </div>

            {/* Memory Layout */}
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-info uppercase tracking-wide">
                Memory layout
              </h4>
              <div className="space-y-2 text-sm">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-ink-muted">Flash base:</span>
                    <span className="font-mono">{selectedChip.flashBase}</span>
                  </div>
                  <div className="flex justify-between text-xs text-ink-faint">
                    <span>Decimal:</span>
                    <span>
                      {parseInt(selectedChip.flashBase, 16).toLocaleString()}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-ink-muted">Flash size:</span>
                    <span className="font-mono">{selectedChip.flashSize}</span>
                  </div>
                  <div className="flex justify-between text-xs text-ink-faint">
                    <span>Decimal:</span>
                    <span>
                      {(parseInt(selectedChip.flashSize, 16) / 1024).toFixed(0)}{" "}
                      KB
                    </span>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-ink-muted">RAM base:</span>
                    <span className="font-mono">{selectedChip.ramBase}</span>
                  </div>
                  <div className="flex justify-between text-xs text-ink-faint">
                    <span>Decimal:</span>
                    <span>
                      {parseInt(selectedChip.ramBase, 16).toLocaleString()}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-ink-muted">RAM size:</span>
                    <span className="font-mono">{selectedChip.ramSize}</span>
                  </div>
                  <div className="flex justify-between text-xs text-ink-faint">
                    <span>Decimal:</span>
                    <span>
                      {(parseInt(selectedChip.ramSize, 16) / 1024).toFixed(0)}{" "}
                      KB
                    </span>
                  </div>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Vector table offset:</span>
                  <span className="font-mono">
                    0x
                    {selectedChip.vectorTableOffset
                      .toString(16)
                      .padStart(4, "0")}
                  </span>
                </div>
              </div>
            </div>

            {/* Detection Patterns */}
            <div className="col-span-2 space-y-3">
              <h4 className="text-sm font-semibold text-info uppercase tracking-wide">
                Detection patterns
              </h4>
              <div className="flex flex-wrap gap-2">
                {selectedChip.patterns.map((pattern, idx) => (
                  <Badge key={idx}>{pattern}</Badge>
                ))}
              </div>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}

interface ChipEditorModalProps {
  chip: ChipDefinition | null;
  onClose: () => void;
  onSave: () => void;
}

const ARCHITECTURES: Array<[string, string]> = [
  ["ArmCortexM0", "ARM Cortex-M0"],
  ["ArmCortexM0Plus", "ARM Cortex-M0+"],
  ["ArmCortexM3", "ARM Cortex-M3"],
  ["ArmCortexM4", "ARM Cortex-M4"],
  ["ArmCortexM7", "ARM Cortex-M7"],
  ["ArmCortexM23", "ARM Cortex-M23"],
  ["ArmCortexM33", "ARM Cortex-M33"],
  ["Mips32", "MIPS32"],
  ["RiscV32", "RISC-V 32"],
];

function ChipEditorModal({ chip, onClose, onSave }: ChipEditorModalProps) {
  const formId = useId();
  const [formData, setFormData] = useState<Omit<ChipDefinition, "isCustom">>({
    family: chip?.family || "",
    manufacturer: chip?.manufacturer || "",
    architecture: chip?.architecture || "ArmCortexM4",
    supported: chip?.supported ?? true,
    patterns: chip?.patterns || [],
    description: chip?.description || "",
    flashBase: chip?.flashBase || "0x00000000",
    flashSize: chip?.flashSize || "0x40000",
    ramBase: chip?.ramBase || "0x20000000",
    ramSize: chip?.ramSize || "0x10000",
    vectorTableOffset: chip?.vectorTableOffset || 0,
  });

  const [patternsText, setPatternsText] = useState(
    chip?.patterns.join(", ") || "",
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const chipDb = getChipDatabase();
      const chipData = {
        ...formData,
        patterns: patternsText
          .split(",")
          .map((p) => p.trim())
          .filter(Boolean),
      };

      if (chip) {
        await chipDb.updateCustomChip(chip.family, chipData);
      } else {
        await chipDb.addCustomChip(chipData);
      }

      onSave();
    } catch (error) {
      alert(
        `Failed to save chip: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={chip ? "Edit custom chip" : "Add custom chip"}
      size="lg"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" form={formId} variant="primary">
            {chip ? "Update" : "Add"} chip
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Family name">
            <Input
              type="text"
              required
              value={formData.family}
              onChange={(e) =>
                setFormData({ ...formData, family: e.target.value })
              }
              disabled={!!chip}
            />
          </Field>

          <Field label="Manufacturer">
            <Input
              type="text"
              required
              value={formData.manufacturer}
              onChange={(e) =>
                setFormData({ ...formData, manufacturer: e.target.value })
              }
            />
          </Field>

          <Field label="Architecture">
            <Select
              value={formData.architecture}
              onChange={(e) =>
                setFormData({ ...formData, architecture: e.target.value })
              }
            >
              {ARCHITECTURES.map(([value, text]) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Flash base" aside="hex">
            <Input
              type="text"
              required
              value={formData.flashBase}
              onChange={(e) =>
                setFormData({ ...formData, flashBase: e.target.value })
              }
              placeholder="0x00000000"
            />
          </Field>

          <Field label="Flash size" aside="hex">
            <Input
              type="text"
              required
              value={formData.flashSize}
              onChange={(e) =>
                setFormData({ ...formData, flashSize: e.target.value })
              }
              placeholder="0x40000"
            />
          </Field>

          <Field label="RAM base" aside="hex">
            <Input
              type="text"
              required
              value={formData.ramBase}
              onChange={(e) =>
                setFormData({ ...formData, ramBase: e.target.value })
              }
              placeholder="0x20000000"
            />
          </Field>

          <Field label="RAM size" aside="hex">
            <Input
              type="text"
              required
              value={formData.ramSize}
              onChange={(e) =>
                setFormData({ ...formData, ramSize: e.target.value })
              }
              placeholder="0x10000"
            />
          </Field>
        </div>

        <Field label="Detection patterns" aside="comma-separated">
          <Input
            type="text"
            required
            value={patternsText}
            onChange={(e) => setPatternsText(e.target.value)}
            placeholder="MyChip, mychip, MYCHIP"
          />
        </Field>

        <Field label="Description">
          <Textarea
            value={formData.description}
            onChange={(e) =>
              setFormData({ ...formData, description: e.target.value })
            }
            rows={2}
            className="resize-none"
          />
        </Field>

        <Checkbox
          label="Decoder supported (ARM Cortex-M only)"
          checked={formData.supported}
          onChange={(e) =>
            setFormData({ ...formData, supported: e.target.checked })
          }
        />
      </form>
    </Dialog>
  );
}

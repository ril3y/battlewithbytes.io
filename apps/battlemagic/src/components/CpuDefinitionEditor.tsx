"use client";

/**
 * CPU Definition Editor
 *
 * UI for creating and editing CPU definitions with custom memory maps
 */

import React, { useState, useCallback } from "react";
import { Download, Plus, Upload } from "lucide-react";
import {
  Button,
  Checkbox,
  Dialog,
  Field,
  Input,
  Panel,
  Select,
  Textarea,
} from "@battlewithbytes/ui";
import {
  CpuDefinition,
  MemoryRegionDefinition,
} from "../lib/cpu/CpuDefinition";
import { getCpuDefinitionManager } from "../lib/cpu/CpuDefinitionManager";
import architectures from "../data/architectures.json";

interface CpuDefinitionEditorProps {
  initialDefinition?: CpuDefinition;
  onSave?: (definition: CpuDefinition) => void;
  onCancel?: () => void;
}

export const CpuDefinitionEditor: React.FC<CpuDefinitionEditorProps> = ({
  initialDefinition,
  onSave,
  onCancel,
}) => {
  const manager = getCpuDefinitionManager();

  // Initialize with either the provided definition or a blank template
  const [definition, setDefinition] = useState<Partial<CpuDefinition>>(() => {
    if (initialDefinition) {
      return initialDefinition;
    }
    const blank = manager.createBlankDefinition();
    return blank;
  });

  const [editingRegion, setEditingRegion] = useState<number | null>(null);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [importText, setImportText] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  // Update definition fields
  const updateField = useCallback(
    (field: keyof CpuDefinition, value: unknown) => {
      setDefinition((prev) => ({ ...prev, [field]: value }));
      setValidationError(null);
    },
    [],
  );

  // Add a new memory region
  const addRegion = useCallback(() => {
    const newRegion: MemoryRegionDefinition = {
      name: "New Region",
      type: "flash",
      start: 0x08000000,
      end: 0x0800ffff,
      size: 0x10000,
      permissions: { read: true, write: false, execute: true },
    };

    setDefinition((prev) => ({
      ...prev,
      memoryRegions: [...(prev.memoryRegions || []), newRegion],
    }));
  }, []);

  // Update a memory region
  const updateRegion = useCallback(
    (index: number, region: MemoryRegionDefinition) => {
      setDefinition((prev) => {
        const regions = [...(prev.memoryRegions || [])];
        regions[index] = region;
        return { ...prev, memoryRegions: regions };
      });
    },
    [],
  );

  // Delete a memory region
  const deleteRegion = useCallback(
    (index: number) => {
      setDefinition((prev) => {
        const regions = [...(prev.memoryRegions || [])];
        regions.splice(index, 1);
        return { ...prev, memoryRegions: regions };
      });
      if (editingRegion === index) {
        setEditingRegion(null);
      }
    },
    [editingRegion],
  );

  // Validate definition
  const validate = useCallback((): boolean => {
    if (!definition.id || definition.id.trim() === "") {
      setValidationError("CPU ID is required");
      return false;
    }
    if (!definition.name || definition.name.trim() === "") {
      setValidationError("CPU name is required");
      return false;
    }
    if (!definition.family || definition.family.trim() === "") {
      setValidationError("CPU family is required");
      return false;
    }
    if (!definition.memoryRegions || definition.memoryRegions.length === 0) {
      setValidationError("At least one memory region is required");
      return false;
    }

    // Check for overlapping regions
    const regions = definition.memoryRegions;
    for (let i = 0; i < regions.length; i++) {
      for (let j = i + 1; j < regions.length; j++) {
        const r1 = regions[i];
        const r2 = regions[j];
        if (!(r1.end < r2.start || r2.end < r1.start)) {
          setValidationError(`Memory regions ${i + 1} and ${j + 1} overlap`);
          return false;
        }
      }
    }

    return true;
  }, [definition]);

  // Save definition
  const handleSave = useCallback(() => {
    if (!validate()) return;

    const cpuDef = definition as CpuDefinition;
    manager.saveCustomDefinition(cpuDef);

    if (onSave) {
      onSave(cpuDef);
    }
  }, [definition, validate, manager, onSave]);

  // Export to JSON
  const handleExport = useCallback(() => {
    const json = JSON.stringify(definition, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${definition.id || "cpu-definition"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [definition]);

  // Import from JSON
  const handleImport = useCallback(() => {
    try {
      const imported = JSON.parse(importText);
      setDefinition(imported);
      setShowImportDialog(false);
      setImportText("");
      setValidationError(null);
    } catch (error) {
      setValidationError(`Invalid JSON: ${error}`);
    }
  }, [importText]);

  // Parse hex address
  const parseAddress = (value: string): number => {
    const cleaned = value.replace(/[^0-9a-fA-F]/g, "");
    return parseInt(cleaned, 16) || 0;
  };

  // Format address as hex
  const formatAddress = (addr: number): string => {
    return "0x" + addr.toString(16).toUpperCase().padStart(8, "0");
  };

  const archGroups = Object.entries(
    architectures.reduce(
      (groups: Record<string, typeof architectures>, arch) => {
        if (!groups[arch.family]) groups[arch.family] = [];
        groups[arch.family].push(arch);
        return groups;
      },
      {},
    ),
  );

  const setPermission = (
    index: number,
    region: MemoryRegionDefinition,
    key: "read" | "write" | "execute",
    value: boolean,
  ) =>
    updateRegion(index, {
      ...region,
      permissions: {
        read: region.permissions?.read || false,
        write: region.permissions?.write || false,
        execute: region.permissions?.execute || false,
        [key]: value,
      },
    });

  return (
    <div className="flex flex-col h-full bg-ground text-ink">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-line">
        <h2 className="font-mono text-sm font-semibold text-accent">
          CPU definition editor
        </h2>
        <div className="flex gap-2">
          <Button
            size="sm"
            icon={<Download aria-hidden="true" />}
            onClick={handleExport}
          >
            Export JSON
          </Button>
          <Button
            size="sm"
            icon={<Upload aria-hidden="true" />}
            onClick={() => setShowImportDialog(true)}
          >
            Import JSON
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Validation Error */}
        {validationError && (
          <div
            role="alert"
            className="p-3 bg-danger/10 border border-danger/50 rounded-control text-danger text-sm"
          >
            {validationError}
          </div>
        )}

        {/* Basic Info */}
        <Panel title="Basic information" bodyClassName="p-3">
          <div className="space-y-2">
            <Field label="CPU ID *">
              <Input
                controlSize="sm"
                type="text"
                value={definition.id || ""}
                onChange={(e) => updateField("id", e.target.value)}
                placeholder="e.g., stm32f407vg"
              />
            </Field>
            <Field label="Name *">
              <Input
                controlSize="sm"
                type="text"
                value={definition.name || ""}
                onChange={(e) => updateField("name", e.target.value)}
                placeholder="e.g., STM32F407VG"
              />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Family *">
                <Input
                  controlSize="sm"
                  type="text"
                  value={definition.family || ""}
                  onChange={(e) => updateField("family", e.target.value)}
                  placeholder="e.g., ARM Cortex-M4"
                />
              </Field>
              <Field label="Vendor">
                <Input
                  controlSize="sm"
                  type="text"
                  value={definition.vendor || ""}
                  onChange={(e) => updateField("vendor", e.target.value)}
                  placeholder="e.g., STMicroelectronics"
                />
              </Field>
            </div>
            <Field label="Architecture">
              <Select
                controlSize="sm"
                value={definition.architecture || ""}
                onChange={(e) => updateField("architecture", e.target.value)}
              >
                <option value="">Select architecture...</option>
                {archGroups.map(([family, archs]) => (
                  <optgroup key={family} label={family}>
                    {archs.map((arch) => (
                      <option key={arch.id} value={arch.name}>
                        {arch.name} - {arch.description}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Flash size" aside="bytes">
                <Input
                  controlSize="sm"
                  type="number"
                  value={definition.flashSize || ""}
                  onChange={(e) =>
                    updateField(
                      "flashSize",
                      parseInt(e.target.value) || undefined,
                    )
                  }
                  placeholder="e.g., 1048576"
                />
              </Field>
              <Field label="RAM size" aside="bytes">
                <Input
                  controlSize="sm"
                  type="number"
                  value={definition.ramSize || ""}
                  onChange={(e) =>
                    updateField(
                      "ramSize",
                      parseInt(e.target.value) || undefined,
                    )
                  }
                  placeholder="e.g., 196608"
                />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="CPU URL">
                <Input
                  controlSize="sm"
                  type="url"
                  value={definition.url || ""}
                  onChange={(e) => updateField("url", e.target.value)}
                  placeholder="https://..."
                />
              </Field>
              <Field label="Datasheet URL">
                <Input
                  controlSize="sm"
                  type="url"
                  value={definition.datasheet || ""}
                  onChange={(e) => updateField("datasheet", e.target.value)}
                  placeholder="https://..."
                />
              </Field>
            </div>
          </div>
        </Panel>

        {/* Memory Regions */}
        <Panel
          title="Memory regions *"
          bodyClassName="p-3"
          actions={
            <Button
              size="xs"
              variant="outline"
              icon={<Plus aria-hidden="true" />}
              onClick={addRegion}
            >
              Add region
            </Button>
          }
        >
          <div className="space-y-2">
            {definition.memoryRegions?.map((region, index) => (
              <div
                key={index}
                className="bg-surface-2 rounded-control border border-line p-2"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono text-ink">
                    {region.name}
                  </span>
                  <div className="flex gap-1">
                    <Button
                      size="xs"
                      onClick={() =>
                        setEditingRegion(editingRegion === index ? null : index)
                      }
                    >
                      {editingRegion === index ? "Done" : "Edit"}
                    </Button>
                    <Button
                      size="xs"
                      variant="danger"
                      onClick={() => deleteRegion(index)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>

                {editingRegion === index && (
                  <div className="mt-2 space-y-2 border-t border-line pt-2">
                    <Field label="Name">
                      <Input
                        controlSize="sm"
                        type="text"
                        value={region.name}
                        onChange={(e) =>
                          updateRegion(index, {
                            ...region,
                            name: e.target.value,
                          })
                        }
                      />
                    </Field>
                    <Field label="Type">
                      <Select
                        controlSize="sm"
                        value={region.type}
                        onChange={(e) =>
                          updateRegion(index, {
                            ...region,
                            type: e.target
                              .value as MemoryRegionDefinition["type"],
                          })
                        }
                      >
                        <option value="flash">Flash (Orange)</option>
                        <option value="ram">RAM (Green)</option>
                        <option value="sram">SRAM (Emerald)</option>
                        <option value="peripheral">Peripheral (Blue)</option>
                        <option value="external_ram">
                          External RAM (Purple)
                        </option>
                        <option value="external_device">
                          External Device (Pink)
                        </option>
                        <option value="system">System (Red)</option>
                        <option value="reserved">Reserved (Gray)</option>
                        <option value="rom">ROM</option>
                      </Select>
                    </Field>
                    <div className="grid grid-cols-2 gap-2">
                      <Field label="Start address">
                        <Input
                          controlSize="sm"
                          type="text"
                          value={formatAddress(region.start)}
                          onChange={(e) => {
                            const start = parseAddress(e.target.value);
                            const size = region.end - region.start + 1;
                            updateRegion(index, {
                              ...region,
                              start,
                              end: start + size - 1,
                              size,
                            });
                          }}
                        />
                      </Field>
                      <Field label="Size" aside="bytes">
                        <Input
                          controlSize="sm"
                          type="number"
                          value={region.size}
                          onChange={(e) => {
                            const size = parseInt(e.target.value) || 0;
                            const end = region.start + size - 1;
                            updateRegion(index, { ...region, size, end });
                          }}
                        />
                      </Field>
                    </div>
                    <div>
                      <div className="text-xs font-medium text-ink-muted mb-1.5">
                        Permissions
                      </div>
                      <div className="flex gap-3">
                        <Checkbox
                          label="Read"
                          className="text-xs"
                          checked={region.permissions?.read || false}
                          onChange={(e) =>
                            setPermission(
                              index,
                              region,
                              "read",
                              e.target.checked,
                            )
                          }
                        />
                        <Checkbox
                          label="Write"
                          className="text-xs"
                          checked={region.permissions?.write || false}
                          onChange={(e) =>
                            setPermission(
                              index,
                              region,
                              "write",
                              e.target.checked,
                            )
                          }
                        />
                        <Checkbox
                          label="Execute"
                          className="text-xs"
                          checked={region.permissions?.execute || false}
                          onChange={(e) =>
                            setPermission(
                              index,
                              region,
                              "execute",
                              e.target.checked,
                            )
                          }
                        />
                      </div>
                    </div>
                    <Field label="Description" aside="optional">
                      <Textarea
                        controlSize="sm"
                        value={region.description || ""}
                        onChange={(e) =>
                          updateRegion(index, {
                            ...region,
                            description: e.target.value,
                          })
                        }
                        rows={2}
                      />
                    </Field>
                  </div>
                )}

                {editingRegion !== index && (
                  <div className="text-xs font-mono text-ink-faint space-y-1">
                    <div>Type: {region.type}</div>
                    <div>
                      Range: {formatAddress(region.start)} -{" "}
                      {formatAddress(region.end)}
                    </div>
                    <div>Size: {(region.size / 1024).toFixed(1)} KB</div>
                    <div>
                      Permissions: {region.permissions?.read ? "R" : "-"}
                      {region.permissions?.write ? "W" : "-"}
                      {region.permissions?.execute ? "X" : "-"}
                    </div>
                  </div>
                )}
              </div>
            ))}

            {(!definition.memoryRegions ||
              definition.memoryRegions.length === 0) && (
              <div className="text-xs text-ink-faint text-center py-4">
                No memory regions defined. Click &ldquo;Add region&rdquo; to
                start.
              </div>
            )}
          </div>
        </Panel>

        {/* Notes */}
        <Panel title="Notes" bodyClassName="p-3">
          <Textarea
            aria-label="Notes"
            controlSize="sm"
            value={definition.notes || ""}
            onChange={(e) => updateField("notes", e.target.value)}
            rows={3}
            placeholder="Additional notes about this CPU..."
          />
        </Panel>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between p-3 border-t border-line">
        <div className="text-xs text-ink-faint">* Required fields</div>
        <div className="flex gap-2">
          <Button onClick={onCancel}>Cancel</Button>
          <Button variant="primary" onClick={handleSave}>
            Save definition
          </Button>
        </div>
      </div>

      {/* Import Dialog */}
      <Dialog
        open={showImportDialog}
        onClose={() => {
          setShowImportDialog(false);
          setImportText("");
          setValidationError(null);
        }}
        title="Import CPU definition"
        size="lg"
        footer={
          <>
            <Button
              onClick={() => {
                setShowImportDialog(false);
                setImportText("");
                setValidationError(null);
              }}
            >
              Cancel
            </Button>
            <Button variant="primary" onClick={handleImport}>
              Import
            </Button>
          </>
        }
      >
        <Textarea
          aria-label="CPU definition JSON"
          controlSize="sm"
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
          rows={15}
          placeholder="Paste JSON here..."
        />
      </Dialog>
    </div>
  );
};

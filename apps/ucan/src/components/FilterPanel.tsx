"use client";

/**
 * Filter Panel Component
 *
 * Controls for filtering CAN messages by ID, direction, and pattern
 */

import React, { useState } from "react";
import { Search, X } from "lucide-react";
import { Button, Checkbox, Input } from "@battlewithbytes/ui";
import { MessageFilter, MessageDirection } from "../types";
import CollapsiblePanel from "./CollapsiblePanel";

interface FilterPanelProps {
  filter: MessageFilter;
  onFilterChange: (filter: Partial<MessageFilter>) => void;
  totalMessages: number;
  filteredMessages: number;
  allCANIds?: number[];
}

export default function FilterPanel({
  filter,
  onFilterChange,
  totalMessages,
  filteredMessages,
  allCANIds = [],
}: FilterPanelProps) {
  const [canIdInput, setCanIdInput] = useState("");
  const [rangeMin, setRangeMin] = useState("");
  const [rangeMax, setRangeMax] = useState("");

  const handleAddCANId = () => {
    if (!canIdInput.trim()) return;

    try {
      const id = canIdInput.startsWith("0x")
        ? parseInt(canIdInput.substring(2), 16)
        : parseInt(canIdInput, 16);

      if (!isNaN(id)) {
        const newIds = new Set(filter.canIds);
        newIds.add(id);
        onFilterChange({ canIds: newIds });
        setCanIdInput("");
      }
    } catch {
      console.error("Invalid CAN ID:", canIdInput);
    }
  };

  const handleRemoveCANId = (id: number) => {
    const newIds = new Set(filter.canIds);
    newIds.delete(id);
    onFilterChange({ canIds: newIds });
  };

  const handleSetRange = () => {
    try {
      const min = rangeMin.startsWith("0x")
        ? parseInt(rangeMin.substring(2), 16)
        : parseInt(rangeMin, 16);

      const max = rangeMax.startsWith("0x")
        ? parseInt(rangeMax.substring(2), 16)
        : parseInt(rangeMax, 16);

      if (!isNaN(min) && !isNaN(max) && min <= max) {
        onFilterChange({ canIdRange: { min, max } });
      }
    } catch {
      console.error("Invalid range:", rangeMin, rangeMax);
    }
  };

  const handleClearRange = () => {
    onFilterChange({ canIdRange: undefined });
    setRangeMin("");
    setRangeMax("");
  };

  const handleClearAllFilters = () => {
    onFilterChange({
      directions: new Set<MessageDirection>(["RX", "TX"]),
      canIds: new Set<number>(),
      canIdRange: undefined,
      dataPattern: undefined,
      searchText: undefined,
      errorsOnly: false,
    });
    setCanIdInput("");
    setRangeMin("");
    setRangeMax("");
  };

  const clearAllButton = (
    <Button size="xs" onClick={handleClearAllFilters}>
      Clear all
    </Button>
  );

  return (
    <CollapsiblePanel
      title="Filters"
      icon={<Search aria-hidden="true" className="size-4 text-ink-muted" />}
      defaultCollapsed={false}
      headerActions={clearAllButton}
    >
      <div className="space-y-4">
        {/* Filter Summary */}
        <div className="p-3 bg-info/10 border border-info/30 rounded-control text-sm">
          <p className="text-info">
            Showing <span className="font-bold">{filteredMessages}</span> of{" "}
            <span className="font-bold">{totalMessages}</span> messages
          </p>
        </div>

        {/* CAN ID Filter */}
        <div>
          <h3 className="text-sm font-semibold text-ink mb-2">CAN ID filter</h3>

          {/* Add CAN ID */}
          <div className="flex gap-2 mb-2">
            <Input
              type="text"
              aria-label="CAN ID"
              value={canIdInput}
              onChange={(e) => setCanIdInput(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleAddCANId()}
              placeholder="0x123 or 123"
              className="flex-1"
            />
            <Button onClick={handleAddCANId}>Add</Button>
          </div>

          {/* Active CAN ID filters */}
          {filter.canIds.size > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {Array.from(filter.canIds).map((id) => (
                <span
                  key={id}
                  className="inline-flex items-center gap-1 px-2 py-1 bg-accent/10 border border-accent/30 rounded-control text-accent text-xs"
                >
                  0x{id.toString(16).toUpperCase().padStart(3, "0")}
                  <button
                    type="button"
                    data-ui="button"
                    aria-label={`Remove 0x${id.toString(16).toUpperCase().padStart(3, "0")}`}
                    onClick={() => handleRemoveCANId(id)}
                    className="cursor-pointer hover:text-danger"
                  >
                    <X aria-hidden="true" className="size-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Quick select from seen IDs */}
          {allCANIds.length > 0 && (
            <details className="text-sm">
              <summary className="cursor-pointer text-ink-muted hover:text-ink mb-2">
                Quick select ({allCANIds.length} IDs seen)
              </summary>
              <div className="max-h-32 overflow-y-auto flex flex-wrap gap-1 p-2 bg-ground rounded-control border border-line">
                {allCANIds.slice(0, 20).map((id) => (
                  <Button
                    key={id}
                    size="xs"
                    onClick={() => {
                      const newIds = new Set(filter.canIds);
                      newIds.add(id);
                      onFilterChange({ canIds: newIds });
                    }}
                    disabled={filter.canIds.has(id)}
                  >
                    0x{id.toString(16).toUpperCase().padStart(3, "0")}
                  </Button>
                ))}
              </div>
            </details>
          )}
        </div>

        {/* CAN ID Range Filter */}
        <div>
          <h3 className="text-sm font-semibold text-ink mb-2">CAN ID range</h3>
          <div className="space-y-2">
            <div className="flex gap-2 items-center">
              <Input
                type="text"
                aria-label="Range start"
                controlSize="sm"
                value={rangeMin}
                onChange={(e) => setRangeMin(e.target.value)}
                placeholder="0x100"
                className="w-20"
              />
              <span className="text-ink-faint text-sm">to</span>
              <Input
                type="text"
                aria-label="Range end"
                controlSize="sm"
                value={rangeMax}
                onChange={(e) => setRangeMax(e.target.value)}
                placeholder="0x1FF"
                className="w-20"
              />
            </div>
            <div className="flex gap-2">
              <Button size="sm" className="flex-1" onClick={handleSetRange}>
                Set range
              </Button>
              {filter.canIdRange && (
                <Button size="sm" variant="danger" onClick={handleClearRange}>
                  Clear
                </Button>
              )}
            </div>
            {filter.canIdRange && (
              <p className="text-xs text-accent">
                Active: 0x{filter.canIdRange.min.toString(16).toUpperCase()} -
                0x
                {filter.canIdRange.max.toString(16).toUpperCase()}
              </p>
            )}
          </div>
        </div>

        {/* Data Pattern Search */}
        <div>
          <h3 className="text-sm font-semibold text-ink mb-2">Data pattern</h3>
          <Input
            type="text"
            aria-label="Data pattern"
            value={filter.dataPattern || ""}
            onChange={(e) =>
              onFilterChange({ dataPattern: e.target.value || undefined })
            }
            placeholder="Hex pattern (e.g., DEAD, DE AD)"
          />
          {filter.dataPattern && (
            <p className="text-xs text-ink-muted mt-1">
              Searching for: {filter.dataPattern.toUpperCase()}
            </p>
          )}
        </div>

        {/* Text Search */}
        <div>
          <h3 className="text-sm font-semibold text-ink mb-2">Text search</h3>
          <Input
            type="text"
            aria-label="Text search"
            value={filter.searchText || ""}
            onChange={(e) =>
              onFilterChange({ searchText: e.target.value || undefined })
            }
            placeholder="Search in messages..."
          />
        </div>

        {/* Errors Only */}
        <div>
          <Checkbox
            label="Show errors only"
            checked={filter.errorsOnly}
            onChange={(e) => onFilterChange({ errorsOnly: e.target.checked })}
          />
        </div>
      </div>
    </CollapsiblePanel>
  );
}

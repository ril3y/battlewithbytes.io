/**
 * Binary Info Panel Component
 *
 * Displays parsed binary information including architecture, vectors,
 * sections, and metadata. Provides interactive features like context menus
 * for setting breakpoints and navigating to addresses.
 */

"use client";

import React, { useState, useMemo, useCallback } from "react";
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Circle,
  Copy,
  Cpu,
  Eye,
  TriangleAlert,
} from "lucide-react";
import { Button, Input } from "@battlewithbytes/ui";
import { BinaryInfo, VectorInfo, VectorType } from "../lib/binary/types";
import { ContextMenu } from "./ContextMenu";

/**
 * Props for BinaryInfoPanel
 */
interface BinaryInfoPanelProps {
  /** Parsed binary information */
  binaryInfo: BinaryInfo | null;

  /** Callback when user requests to set breakpoint */
  onSetBreakpoint?: (address: number) => void;

  /** Callback when user wants to jump to address */
  onJumpToAddress?: (address: number) => void;

  /** Callback when user wants to view memory at address */
  onViewMemory?: (address: number) => void;

  /** Optional CSS class name */
  className?: string;
}

/**
 * Binary Info Panel
 *
 * Features:
 * - Architecture and metadata display
 * - Vector table with interactive elements
 * - Section information
 * - Symbol table (if available)
 * - Memory map visualization
 * - Context menus for actions
 */
export const BinaryInfoPanel: React.FC<BinaryInfoPanelProps> = ({
  binaryInfo,
  onSetBreakpoint,
  onJumpToAddress,
  onViewMemory,
  className = "",
}) => {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set(["overview", "vectors"]),
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedVector, setSelectedVector] = useState<VectorInfo | null>(null);

  /**
   * Toggle section expansion
   */
  const toggleSection = useCallback((section: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(section)) {
        next.delete(section);
      } else {
        next.add(section);
      }
      return next;
    });
  }, []);

  /**
   * Format address as hex string
   */
  const formatAddress = useCallback((addr: number | undefined): string => {
    if (addr === undefined) return "N/A";
    return `0x${addr.toString(16).toUpperCase().padStart(8, "0")}`;
  }, []);

  /**
   * Format size in human-readable form
   */
  const formatSize = useCallback((size: number): string => {
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(2)} KB`;
    return `${(size / (1024 * 1024)).toFixed(2)} MB`;
  }, []);

  /**
   * Get vector type color
   */
  const getVectorTypeColor = useCallback((type: VectorType): string => {
    switch (type) {
      case "reset":
        return "text-red-500";
      case "nmi":
        return "text-orange-500";
      case "hardfault":
        return "text-red-400";
      case "irq":
        return "text-blue-500";
      case "exception":
        return "text-yellow-500";
      case "trap":
        return "text-purple-500";
      default:
        return "text-ink-faint";
    }
  }, []);

  /**
   * Filter vectors based on search term
   */
  const filteredVectors = useMemo(() => {
    if (!binaryInfo || !searchTerm) return binaryInfo?.vectors || [];

    const term = searchTerm.toLowerCase();
    return binaryInfo.vectors.filter(
      (v) =>
        v.name.toLowerCase().includes(term) ||
        v.type.toLowerCase().includes(term) ||
        formatAddress(v.address).toLowerCase().includes(term) ||
        formatAddress(v.handlerAddress).toLowerCase().includes(term),
    );
  }, [binaryInfo, searchTerm, formatAddress]);

  if (!binaryInfo) {
    return (
      <div className={`bg-surface text-ink p-4 rounded ${className}`}>
        <p className="text-center text-ink-faint">No binary loaded</p>
      </div>
    );
  }

  return (
    <div className={`bg-surface text-ink overflow-auto ${className}`}>
      {/* Header */}
      <div className="border-b border-line p-4">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Cpu aria-hidden="true" className="size-5" />
          Binary information
        </h2>
      </div>

      {/* Overview Section */}
      <div className="border-b border-line">
        <Button
          variant="ghost"
          block
          className="!h-9 !justify-between !rounded-none !px-4 text-sm"
          aria-expanded={expandedSections.has("overview")}
          onClick={() => toggleSection("overview")}
        >
          <span className="font-medium">Overview</span>{" "}
          {expandedSections.has("overview") ? (
            <ChevronDown aria-hidden="true" />
          ) : (
            <ChevronRight aria-hidden="true" />
          )}
        </Button>
        {expandedSections.has("overview") && (
          <div className="px-4 py-2 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-muted">Architecture:</span>
              <span className="font-mono">{binaryInfo.architecture}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Format:</span>
              <span className="font-mono">{binaryInfo.metadata.format}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Entry Point:</span>
              <span
                className="font-mono text-info cursor-pointer hover:underline"
                onClick={() => onJumpToAddress?.(binaryInfo.entryPoint)}
              >
                {formatAddress(binaryInfo.entryPoint)}
              </span>
            </div>
            {binaryInfo.stackPointer && (
              <div className="flex justify-between">
                <span className="text-ink-muted">Stack Pointer:</span>
                <span className="font-mono">
                  {formatAddress(binaryInfo.stackPointer)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-ink-muted">File Size:</span>
              <span className="font-mono">
                {formatSize(binaryInfo.metadata.fileSize)}
              </span>
            </div>
            {binaryInfo.metadata.endianness && (
              <div className="flex justify-between">
                <span className="text-ink-muted">Endianness:</span>
                <span className="font-mono">
                  {binaryInfo.metadata.endianness === "little"
                    ? "Little Endian"
                    : "Big Endian"}
                </span>
              </div>
            )}
            {binaryInfo.metadata.architectureMetadata?.arch === "ARM" && (
              <>
                <div className="flex justify-between">
                  <span className="text-ink-muted">ARM Version:</span>
                  <span className="font-mono">
                    {
                      binaryInfo.metadata.architectureMetadata.specific
                        .archVersion
                    }
                  </span>
                </div>
                {binaryInfo.metadata.architectureMetadata.specific
                  .processorType && (
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Processor:</span>
                    <span className="font-mono">
                      {
                        binaryInfo.metadata.architectureMetadata.specific
                          .processorType
                      }
                    </span>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Vector Table Section */}
      <div className="border-b border-line">
        <Button
          variant="ghost"
          block
          className="!h-9 !justify-between !rounded-none !px-4 text-sm"
          aria-expanded={expandedSections.has("vectors")}
          onClick={() => toggleSection("vectors")}
        >
          <span className="font-medium">
            Vector Table ({binaryInfo.vectors.length} entries)
          </span>{" "}
          {expandedSections.has("vectors") ? (
            <ChevronDown aria-hidden="true" />
          ) : (
            <ChevronRight aria-hidden="true" />
          )}
        </Button>
        {expandedSections.has("vectors") && (
          <div className="px-4 py-2">
            {/* Search bar */}
            <Input
              controlSize="sm"
              type="text"
              aria-label="Search vectors"
              placeholder="Search vectors..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="mb-2"
            />

            {/* Vector list */}
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {filteredVectors.length === 0 ? (
                <p className="text-ink-faint text-sm">No vectors found</p>
              ) : (
                filteredVectors.map((vector, idx) => (
                  <div
                    key={idx}
                    className="text-sm hover:bg-surface-2 px-2 py-1 rounded cursor-pointer"
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setSelectedVector(vector);
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-ink-faint font-mono w-8">
                          {vector.index}:
                        </span>
                        <span
                          className={`font-medium ${getVectorTypeColor(vector.type)}`}
                        >
                          {vector.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-xs">
                        <span className="font-mono text-ink-muted">
                          @{formatAddress(vector.address)}
                        </span>
                        <span className="font-mono text-info">
                          →{formatAddress(vector.handlerAddress)}
                        </span>
                        {!vector.enabled && (
                          <span className="text-danger">disabled</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Sections */}
      <div className="border-b border-line">
        <Button
          variant="ghost"
          block
          className="!h-9 !justify-between !rounded-none !px-4 text-sm"
          aria-expanded={expandedSections.has("sections")}
          onClick={() => toggleSection("sections")}
        >
          <span className="font-medium">
            Sections ({binaryInfo.sections.length})
          </span>{" "}
          {expandedSections.has("sections") ? (
            <ChevronDown aria-hidden="true" />
          ) : (
            <ChevronRight aria-hidden="true" />
          )}
        </Button>
        {expandedSections.has("sections") && (
          <div className="px-4 py-2">
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {binaryInfo.sections.map((section, idx) => (
                <div
                  key={idx}
                  className="text-sm hover:bg-surface-2 px-2 py-1 rounded"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-medium">
                      {section.name}
                    </span>
                    <div className="flex items-center gap-4 text-xs">
                      <span className="text-ink-muted">{section.type}</span>
                      <span className="font-mono text-ink-muted">
                        {formatAddress(section.address)}
                      </span>
                      <span className="text-ink-faint">
                        {formatSize(section.size)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Memory Map */}
      {binaryInfo.memoryMap && binaryInfo.memoryMap.length > 0 && (
        <div className="border-b border-line">
          <Button
            variant="ghost"
            block
            className="!h-9 !justify-between !rounded-none !px-4 text-sm"
            aria-expanded={expandedSections.has("memory")}
            onClick={() => toggleSection("memory")}
          >
            <span className="font-medium">
              Memory Map ({binaryInfo.memoryMap.length} regions)
            </span>{" "}
            {expandedSections.has("memory") ? (
              <ChevronDown aria-hidden="true" />
            ) : (
              <ChevronRight aria-hidden="true" />
            )}
          </Button>
          {expandedSections.has("memory") && (
            <div className="px-4 py-2">
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {binaryInfo.memoryMap.map((region, idx) => (
                  <div
                    key={idx}
                    className="text-sm hover:bg-surface-2 px-2 py-1 rounded"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{region.name}</span>
                      <div className="flex items-center gap-4 text-xs">
                        <span
                          className={`px-1 rounded ${
                            region.type === "flash"
                              ? "bg-blue-800"
                              : region.type === "ram"
                                ? "bg-green-800"
                                : region.type === "peripheral"
                                  ? "bg-yellow-800"
                                  : "bg-gray-700"
                          }`}
                        >
                          {region.type}
                        </span>
                        <span className="font-mono text-ink-muted">
                          {formatAddress(region.start)} -{" "}
                          {formatAddress(region.end)}
                        </span>
                        <span className="text-ink-faint">
                          {formatSize(region.size)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Symbols (if available) */}
      {binaryInfo.symbols && binaryInfo.symbols.length > 0 && (
        <div className="border-b border-line">
          <Button
            variant="ghost"
            block
            className="!h-9 !justify-between !rounded-none !px-4 text-sm"
            aria-expanded={expandedSections.has("symbols")}
            onClick={() => toggleSection("symbols")}
          >
            <span className="font-medium">
              Symbols ({binaryInfo.symbols.length})
            </span>{" "}
            {expandedSections.has("symbols") ? (
              <ChevronDown aria-hidden="true" />
            ) : (
              <ChevronRight aria-hidden="true" />
            )}
          </Button>
          {expandedSections.has("symbols") && (
            <div className="px-4 py-2">
              <div className="space-y-1 max-h-64 overflow-y-auto">
                {binaryInfo.symbols.slice(0, 100).map((symbol, idx) => (
                  <div
                    key={idx}
                    className="text-sm hover:bg-surface-2 px-2 py-1 rounded"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono">{symbol.name}</span>
                      <div className="flex items-center gap-4 text-xs">
                        <span className="text-ink-muted">{symbol.type}</span>
                        <span
                          className="font-mono text-info cursor-pointer hover:underline"
                          onClick={() => onJumpToAddress?.(symbol.address)}
                        >
                          {formatAddress(symbol.address)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Warnings */}
      {binaryInfo.warnings && binaryInfo.warnings.length > 0 && (
        <div className="border-b border-line">
          <Button
            variant="ghost"
            block
            className="!h-9 !justify-between !rounded-none !px-4 text-sm"
            aria-expanded={expandedSections.has("warnings")}
            onClick={() => toggleSection("warnings")}
          >
            <span className="flex items-center gap-1.5 font-medium text-warn">
              <TriangleAlert aria-hidden="true" />
              Warnings ({binaryInfo.warnings.length})
            </span>{" "}
            {expandedSections.has("warnings") ? (
              <ChevronDown aria-hidden="true" />
            ) : (
              <ChevronRight aria-hidden="true" />
            )}
          </Button>
          {expandedSections.has("warnings") && (
            <div className="px-4 py-2">
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {binaryInfo.warnings.map((warning, idx) => (
                  <div key={idx} className="text-sm text-warn px-2 py-1">
                    {warning}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Context menu for vectors */}
      {selectedVector && (
        <ContextMenu
          x={0}
          y={0}
          items={[
            {
              label: `Set breakpoint at ${formatAddress(selectedVector.handlerAddress)}`,
              onClick: () => {
                if (selectedVector.handlerAddress) {
                  onSetBreakpoint?.(selectedVector.handlerAddress);
                }
                setSelectedVector(null);
              },
              icon: (
                <Circle
                  aria-hidden="true"
                  className="size-3.5 fill-current text-danger"
                />
              ),
            },
            {
              label: "Jump to handler",
              onClick: () => {
                if (selectedVector.handlerAddress) {
                  onJumpToAddress?.(selectedVector.handlerAddress);
                }
                setSelectedVector(null);
              },
              icon: <ArrowRight aria-hidden="true" className="size-3.5" />,
            },
            {
              label: "View in memory",
              onClick: () => {
                if (selectedVector.handlerAddress) {
                  onViewMemory?.(selectedVector.handlerAddress);
                }
                setSelectedVector(null);
              },
              icon: <Eye aria-hidden="true" className="size-3.5" />,
            },
            {
              label: "Copy address",
              onClick: () => {
                if (selectedVector.handlerAddress) {
                  navigator.clipboard.writeText(
                    formatAddress(selectedVector.handlerAddress),
                  );
                }
                setSelectedVector(null);
              },
              icon: <Copy aria-hidden="true" className="size-3.5" />,
            },
          ]}
          onClose={() => setSelectedVector(null)}
        />
      )}
    </div>
  );
};

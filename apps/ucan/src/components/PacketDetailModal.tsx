"use client";

/**
 * Packet Detail Modal Component
 *
 * Full-screen overlay modal for detailed packet inspection
 */

import React, { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  TriangleAlert,
} from "lucide-react";
import {
  Button,
  Dialog,
  IconButton,
  isEditableTarget,
  Kbd,
} from "@battlewithbytes/ui";
import { CANMessage } from "../types";
import {
  formatTimestamp,
  formatCANId,
  formatBytes,
  formatBinary,
  formatASCII,
} from "../utils/formatters";
import {
  normalizeCANId,
  formatDecodedField,
} from "../overlays/decoder/messageDecoder";
import type { DecodedMessage } from "../overlays/types";

interface PacketDetailModalProps {
  message: CANMessage | undefined;
  isOpen: boolean;
  onClose: () => void;
  onNavigate?: (direction: "prev" | "next") => void;
  hasPrev?: boolean;
  hasNext?: boolean;
  isOverlayActive?: boolean;
  decodedMessages?: Map<string, DecodedMessage>;
}

export default function PacketDetailModal({
  message,
  isOpen,
  onClose,
  onNavigate,
  hasPrev = false,
  hasNext = false,
  isOverlayActive = false,
  decodedMessages,
}: PacketDetailModalProps) {
  const [activeTab, setActiveTab] = useState<"hex" | "decoded">("hex");

  // Get decoded message if available
  const decodedMessage =
    message && decodedMessages
      ? decodedMessages.get(normalizeCANId(message.canId))
      : undefined;

  // Show decoded tab only if overlay is active and message is decoded
  const showDecodedTab = isOverlayActive && decodedMessage;

  // Reset to hex tab when message changes or modal opens
  useEffect(() => {
    if (isOpen) {
      setActiveTab("hex");
    }
  }, [isOpen, message?.id]);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      // Not from a field, and not while another dialog is open on top.
      if (e.defaultPrevented || isEditableTarget(e.target)) return;
      if (document.querySelectorAll("dialog[open]").length > 1) return;

      switch (e.key) {
        case "ArrowLeft":
          if (hasPrev && onNavigate) {
            e.preventDefault();
            onNavigate("prev");
          }
          break;
        case "ArrowRight":
          if (hasNext && onNavigate) {
            e.preventDefault();
            onNavigate("next");
          }
          break;
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onNavigate, hasPrev, hasNext]);

  if (!message) {
    return null;
  }

  const headerActions = (
    <>
      {showDecodedTab && (
        <div className="flex gap-1" role="group" aria-label="Packet view">
          <Button
            size="sm"
            variant="ghost"
            aria-pressed={activeTab === "hex"}
            onClick={() => setActiveTab("hex")}
          >
            Hex view
          </Button>
          <Button
            size="sm"
            variant="ghost"
            aria-pressed={activeTab === "decoded"}
            onClick={() => setActiveTab("decoded")}
          >
            Decoded
          </Button>
        </div>
      )}
      {onNavigate && (hasPrev || hasNext) && (
        <div className="flex gap-1">
          <IconButton
            label="Previous packet (←)"
            size="sm"
            variant="secondary"
            disabled={!hasPrev}
            onClick={() => onNavigate("prev")}
          >
            <ChevronLeft aria-hidden="true" />
          </IconButton>
          <IconButton
            label="Next packet (→)"
            size="sm"
            variant="secondary"
            disabled={!hasNext}
            onClick={() => onNavigate("next")}
          >
            <ChevronRight aria-hidden="true" />
          </IconButton>
        </div>
      )}
    </>
  );

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title="Packet details"
      size="xl"
      headerActions={headerActions}
      footer={
        <>
          <span className="mr-auto flex items-center gap-3 text-xs text-ink-faint">
            {onNavigate && (hasPrev || hasNext) && (
              <span className="flex items-center gap-1">
                <Kbd>←</Kbd>
                <Kbd>→</Kbd> to navigate
              </span>
            )}
          </span>
          <Button onClick={onClose}>Close</Button>
        </>
      }
    >
      <div className="space-y-6">
        {/* Message Header */}
        <div className="border-b border-line pb-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-ink-muted">
              {formatTimestamp(message.timestamp, true)}
            </p>
            {showDecodedTab && decodedMessage && (
              <span className="text-info text-sm font-semibold">
                {decodedMessage.definition?.name}
              </span>
            )}
          </div>
        </div>

        {/* Hex View */}
        {activeTab === "hex" && (
          <>
            {/* Basic Info Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-ground border border-line rounded-panel p-4">
                <div className="text-xs text-ink-faint mb-2">Direction</div>
                <div
                  className={`text-xl font-bold ${message.direction === "RX" ? "text-accent" : "text-info"}`}
                >
                  {message.direction === "RX"
                    ? "Receive (RX)"
                    : "Transmit (TX)"}
                </div>
              </div>

              <div className="bg-ground border border-line rounded-panel p-4">
                <div className="text-xs text-ink-faint mb-2">CAN ID</div>
                <div className="text-xl font-bold text-ink font-mono">
                  {formatCANId(message.canId, message.isExtended)}
                  <div className="text-sm text-ink-muted mt-1 font-normal">
                    Decimal: {message.canId} •{" "}
                    {message.isExtended
                      ? "Extended (29-bit)"
                      : "Standard (11-bit)"}
                  </div>
                </div>
              </div>

              <div className="bg-ground border border-line rounded-panel p-4">
                <div className="text-xs text-ink-faint mb-2">Data Length</div>
                <div className="text-xl font-bold text-ink">
                  {message.length} {message.length === 1 ? "byte" : "bytes"}
                </div>
              </div>

              <div className="bg-ground border border-line rounded-panel p-4">
                <div className="text-xs text-ink-faint mb-2">Message Type</div>
                <div className="text-xl font-bold text-ink">{message.type}</div>
              </div>
            </div>

            {/* Data Breakdown */}
            <div className="bg-ground border border-line rounded-panel p-4">
              <h3 className="text-lg font-semibold text-ink mb-4">
                Data Breakdown
              </h3>
              <div className="space-y-4">
                {/* Hex */}
                <div>
                  <div className="text-xs text-ink-faint mb-2">Hexadecimal</div>
                  <div className="font-mono text-lg text-ink bg-ground p-3 rounded-control border border-line">
                    {formatBytes(message.data, " ")}
                  </div>
                </div>

                {/* Binary */}
                <div>
                  <div className="text-xs text-ink-faint mb-2">Binary</div>
                  <div className="font-mono text-sm text-ink bg-ground p-3 rounded-control border border-line break-all">
                    {formatBinary(message.data, " ")}
                  </div>
                </div>

                {/* Decimal */}
                <div>
                  <div className="text-xs text-ink-faint mb-2">Decimal</div>
                  <div className="font-mono text-lg text-ink bg-ground p-3 rounded-control border border-line">
                    {Array.from(message.data).join(" ")}
                  </div>
                </div>

                {/* ASCII */}
                <div>
                  <div className="text-xs text-ink-faint mb-2">
                    ASCII (printable characters)
                  </div>
                  <div className="font-mono text-lg text-ink bg-ground p-3 rounded-control border border-line">
                    {formatASCII(message.data) || "(no printable characters)"}
                  </div>
                </div>
              </div>
            </div>

            {/* Byte Table */}
            <div className="bg-ground border border-line rounded-panel p-4">
              <h3 className="text-lg font-semibold text-ink mb-4">
                Byte-by-Byte Breakdown
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b-2 border-line">
                    <tr className="text-ink-muted">
                      <th className="text-left py-3 px-2 font-semibold">
                        Byte #
                      </th>
                      <th className="text-left py-3 px-2 font-semibold">Hex</th>
                      <th className="text-left py-3 px-2 font-semibold">
                        Decimal
                      </th>
                      <th className="text-left py-3 px-2 font-semibold">
                        Binary
                      </th>
                      <th className="text-left py-3 px-2 font-semibold">
                        ASCII
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {Array.from(message.data).map((byte, idx) => (
                      <tr
                        key={idx}
                        className="text-ink hover:bg-surface-2/50 transition-colors"
                      >
                        <td className="py-3 px-2 text-ink-muted font-semibold">
                          {idx}
                        </td>
                        <td className="py-3 px-2 font-mono text-accent">
                          0x
                          {byte.toString(16).toUpperCase().padStart(2, "0")}
                        </td>
                        <td className="py-3 px-2 font-mono">{byte}</td>
                        <td className="py-3 px-2 font-mono text-xs text-info">
                          {byte.toString(2).padStart(8, "0")}
                        </td>
                        <td className="py-3 px-2 font-mono text-violet">
                          {byte >= 32 && byte <= 126
                            ? String.fromCharCode(byte)
                            : "·"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Error Info */}
            {message.error && (
              <div className="bg-danger/10 border border-danger/50 rounded-panel p-4">
                <div className="text-sm text-danger mb-1 font-semibold">
                  Error
                </div>
                <div className="text-danger">{message.error}</div>
              </div>
            )}
          </>
        )}

        {/* Decoded View */}
        {activeTab === "decoded" && decodedMessage && (
          <>
            {/* Message Info */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-ground border border-line rounded-panel p-4">
                <div className="text-xs text-ink-faint mb-2">CAN ID</div>
                <div className="text-xl font-bold text-ink font-mono">
                  {formatCANId(message.canId, message.isExtended)}
                </div>
              </div>

              <div className="bg-ground border border-line rounded-panel p-4">
                <div className="text-xs text-ink-faint mb-2">Data Length</div>
                <div className="text-xl font-bold text-ink">
                  {message.length} {message.length === 1 ? "byte" : "bytes"}
                </div>
              </div>
            </div>

            {/* Message Description */}
            {decodedMessage.definition?.description && (
              <div className="bg-ground border border-line rounded-panel p-4">
                <div className="text-xs text-ink-faint mb-2">Description</div>
                <p className="text-ink italic">
                  {decodedMessage.definition.description}
                </p>
              </div>
            )}

            {/* Raw Data */}
            <div className="bg-ground border border-line rounded-panel p-4">
              <div className="text-xs text-ink-faint mb-2">Raw Data (Hex)</div>
              <div className="font-mono text-lg text-ink bg-ground p-3 rounded-control border border-line">
                {formatBytes(message.data, " ")}
              </div>
            </div>

            {/* Decoded Fields */}
            <div className="bg-ground border border-line rounded-panel p-4">
              <h3 className="text-lg font-semibold text-ink mb-4">
                Decoded Fields
              </h3>
              <div className="space-y-3">
                {Object.entries(decodedMessage.fields).map(
                  ([fieldName, field]) => (
                    <div
                      key={fieldName}
                      className={`border rounded-panel p-4 ${
                        field.valid
                          ? "border-line bg-surface/50"
                          : "border-danger/50 bg-danger/10"
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="text-ink font-semibold">
                              {field.name}
                            </h4>
                            {!field.valid && (
                              <span
                                className="text-danger text-xs px-2 py-0.5 bg-danger/10 rounded-control"
                                title="Value out of valid range"
                              >
                                <TriangleAlert
                                  aria-hidden="true"
                                  className="mr-1 inline size-3"
                                />
                                Out of range
                              </span>
                            )}
                          </div>
                          {field.description && (
                            <p className="text-ink-muted text-sm mt-1">
                              {field.description}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <div
                            className={`text-2xl font-bold font-mono ${
                              field.valid ? "text-accent" : "text-danger"
                            }`}
                          >
                            {formatDecodedField(field, { mark: false })}
                          </div>
                          {field.unit && (
                            <div className="text-ink-faint text-sm mt-1">
                              {field.unit}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="text-xs text-ink-faint mt-2 border-t border-line pt-2">
                        Raw value:{" "}
                        {typeof field.rawValue === "boolean"
                          ? field.rawValue
                            ? "true"
                            : "false"
                          : Array.isArray(field.rawValue)
                            ? `[${field.rawValue.join(", ")}]`
                            : field.rawValue}
                      </div>
                    </div>
                  ),
                )}
              </div>
            </div>

            {/* Validation Summary */}
            <div
              className={`border rounded-panel p-4 ${
                Object.values(decodedMessage.fields).every((f) => f.valid)
                  ? "border-accent/50 bg-accent/10"
                  : "border-warn/50 bg-warn/10"
              }`}
            >
              <div className="flex items-center gap-2">
                {Object.values(decodedMessage.fields).every((f) => f.valid) ? (
                  <CircleCheck
                    aria-hidden="true"
                    className="size-5 text-accent"
                  />
                ) : (
                  <TriangleAlert
                    aria-hidden="true"
                    className="size-5 text-warn"
                  />
                )}
                <div>
                  <div className="font-semibold text-ink">
                    Validation Status
                  </div>
                  <div className="text-sm text-ink">
                    {
                      Object.values(decodedMessage.fields).filter(
                        (f) => f.valid,
                      ).length
                    }{" "}
                    / {Object.keys(decodedMessage.fields).length} fields valid
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </Dialog>
  );
}

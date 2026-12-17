"use client";

/**
 * Message Log Component
 *
 * Wireshark-like display for CAN packets with filtering and search
 */

import React, { useRef, useEffect, useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  CircleAlert,
  Inbox,
  Info,
  TriangleAlert,
} from "lucide-react";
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
  getInlineAnnotations,
  formatDecodedField,
} from "../overlays/decoder/messageDecoder";
import type { DecodedMessage } from "../overlays/types";

interface MessageLogProps {
  messages: CANMessage[];
  onMessageSelect?: (messageId: string) => void;
  selectedMessageId?: string;
  autoScroll?: boolean;
  showTimestamps?: boolean;
  viewMode?: "list" | "hex" | "decoded" | "detail";
  reverseOrder?: boolean;
  onContextMenu?: (message: CANMessage, x: number, y: number) => void;
  decodedMessages?: Map<string, DecodedMessage>;
  isOverlayActive?: boolean;
}

export default function MessageLog({
  messages,
  onMessageSelect,
  selectedMessageId,
  autoScroll = true,
  showTimestamps = true,
  viewMode = "list",
  reverseOrder = true,
  onContextMenu,
  decodedMessages,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  isOverlayActive = false,
}: MessageLogProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Auto-scroll when new messages arrive
  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      if (reverseOrder) {
        // Scroll to top for reverse order (newest first)
        scrollRef.current.scrollTop = 0;
      } else {
        // Scroll to bottom for normal order (oldest first)
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    }
  }, [messages, autoScroll, reverseOrder]);

  const handleMessageClick = React.useCallback(
    (message: CANMessage) => {
      if (onMessageSelect) {
        onMessageSelect(message.id);
      }
    },
    [onMessageSelect],
  );

  const handleMessageRightClick = React.useCallback(
    (e: React.MouseEvent, message: CANMessage) => {
      e.preventDefault();
      if (onContextMenu) {
        onContextMenu(message, e.clientX, e.clientY);
      }
    },
    [onContextMenu],
  );

  // Apply reverse order if requested - memoize to avoid re-computation
  const displayMessages = React.useMemo(
    () => (reverseOrder ? [...messages].reverse() : messages),
    [messages, reverseOrder],
  );

  if (messages.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-ink-faint">
        <div className="text-center">
          <p className="mb-2 flex items-center justify-center gap-2 text-lg">
            <Inbox aria-hidden="true" className="size-5" />
            No messages captured
          </p>
          <p className="text-sm">
            Connect to a uCAN device to start capturing CAN packets
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-ground">
      {/* Header Row */}
      {viewMode === "list" && (
        <div className="sticky top-0 bg-surface-2 border-b-2 border-line-strong px-2 py-2 text-sm font-semibold text-ink z-10">
          <div className="flex items-center gap-2">
            {showTimestamps && <span className="w-20 flex-shrink-0">Time</span>}
            <span className="w-10 flex-shrink-0">Dir</span>
            <span className="w-20 flex-shrink-0">CAN ID</span>
            <span className="w-8 flex-shrink-0 text-center">Len</span>
            <span className="flex-1 min-w-0">Data</span>
          </div>
        </div>
      )}

      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto"
        style={{ scrollBehavior: autoScroll ? "smooth" : "auto" }}
      >
        {viewMode === "list" && (
          <div className="divide-y divide-line">
            {displayMessages.map((message) => (
              <MessageRow
                key={message.id}
                message={message}
                isSelected={message.id === selectedMessageId}
                isHovered={message.id === hoveredId}
                showTimestamps={showTimestamps}
                onClick={() => handleMessageClick(message)}
                onContextMenu={(e) => handleMessageRightClick(e, message)}
                onMouseEnter={() => setHoveredId(message.id)}
                onMouseLeave={() => setHoveredId(null)}
              />
            ))}
          </div>
        )}

        {viewMode === "hex" && (
          <div className="p-2 space-y-2">
            {displayMessages.map((message) => {
              const canIdStr = normalizeCANId(message.canId);
              const decoded = decodedMessages?.get(canIdStr);
              return (
                <HexMessageRow
                  key={message.id}
                  message={message}
                  showTimestamps={showTimestamps}
                  decodedMessage={decoded}
                />
              );
            })}
          </div>
        )}

        {viewMode === "decoded" && (
          <div className="p-2 space-y-2">
            {displayMessages.map((message) => {
              const canIdStr = normalizeCANId(message.canId);
              const decoded = decodedMessages?.get(canIdStr);
              return (
                <DecodedMessageRow
                  key={message.id}
                  message={message}
                  showTimestamps={showTimestamps}
                  decodedMessage={decoded}
                />
              );
            })}
          </div>
        )}

        {viewMode === "detail" && selectedMessageId && (
          <DetailedMessageView
            message={messages.find((m) => m.id === selectedMessageId)}
          />
        )}
      </div>
    </div>
  );
}

/**
 * Single message row (list view)
 */
interface MessageRowProps {
  message: CANMessage;
  isSelected: boolean;
  isHovered: boolean;
  showTimestamps: boolean;
  onClick: () => void;
  onContextMenu: (e: React.MouseEvent) => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

const MessageRow = React.memo(function MessageRow({
  message,
  isSelected,
  isHovered,
  showTimestamps,
  onClick,
  onContextMenu,
  onMouseEnter,
  onMouseLeave,
}: MessageRowProps) {
  // Special styling for INFO messages (STATS/STATUS)
  const isInfoMessage = message.type === "STATS" || message.type === "STATUS";
  const isErrorMessage = message.type === "CAN_ERR";

  const directionColor = isInfoMessage
    ? "text-violet"
    : isErrorMessage
      ? "text-danger"
      : message.direction === "RX"
        ? "text-accent"
        : "text-info";

  const directionBg = isInfoMessage
    ? "bg-violet/5"
    : isErrorMessage
      ? "bg-danger/5"
      : message.direction === "RX"
        ? "bg-accent/5"
        : "bg-info/5";

  const symbolClass = "size-3";
  const directionSymbol = isInfoMessage ? (
    <Info aria-hidden="true" className={symbolClass} />
  ) : isErrorMessage ? (
    <CircleAlert aria-hidden="true" className={symbolClass} />
  ) : message.direction === "RX" ? (
    <ArrowDownToLine aria-hidden="true" className={symbolClass} />
  ) : (
    <ArrowUpFromLine aria-hidden="true" className={symbolClass} />
  );

  const rowBg = isSelected
    ? "bg-warn/10 border-l-4 border-warn"
    : isHovered
      ? "bg-surface-2/50"
      : directionBg;

  return (
    <div
      className={`px-2 py-1.5 cursor-pointer transition-colors ${rowBg} hover:bg-surface-2/70`}
      onClick={onClick}
      onContextMenu={onContextMenu}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div className="flex items-center gap-2 text-sm">
        {/* Timestamp */}
        {showTimestamps && (
          <span className="text-ink-faint w-20 flex-shrink-0 font-mono">
            {formatTimestamp(message.timestamp)}
          </span>
        )}

        {/* Direction / Type */}
        <span
          className={`${directionColor} w-10 flex-shrink-0 flex items-center gap-0.5`}
        >
          {directionSymbol}
          <span className="font-semibold text-xs">
            {isInfoMessage ? message.type.substring(0, 4) : message.direction}
          </span>
        </span>

        {/* CAN ID */}
        <span
          className={`${directionColor} font-bold w-20 flex-shrink-0 font-mono`}
        >
          {formatCANId(message.canId, message.isExtended)}
        </span>

        {/* Length */}
        <span className="text-ink-muted w-8 flex-shrink-0 text-center">
          [{message.length}]
        </span>

        {/* Data bytes */}
        <div className="flex-1 min-w-0 max-w-md overflow-x-auto flex gap-1 font-mono">
          {Array.from(message.data).map((byte, idx) => (
            <span
              key={idx}
              className={`flex-shrink-0 ${idx % 2 === 0 ? "text-ink" : "text-ink-muted"}`}
            >
              {byte.toString(16).toUpperCase().padStart(2, "0")}
            </span>
          ))}
        </div>

        {/* Error indicator */}
        {message.error && (
          <span className="flex flex-shrink-0 items-center gap-1 text-xs text-danger">
            <TriangleAlert aria-hidden="true" className="size-3" />
            {message.error}
          </span>
        )}
      </div>
    </div>
  );
});

/**
 * Hex dump message row
 */
interface HexMessageRowProps {
  message: CANMessage;
  showTimestamps: boolean;
  decodedMessage?: DecodedMessage;
}

const HexMessageRow = React.memo(function HexMessageRow({
  message,
  showTimestamps,
  decodedMessage,
}: HexMessageRowProps) {
  const directionColor =
    message.direction === "RX" ? "text-accent" : "text-info";

  // Get inline annotations if message is decoded
  const annotations = decodedMessage
    ? getInlineAnnotations(decodedMessage)
    : [];
  const annotationMap = new Map(
    annotations.map((a) => [a.byteIndex, a.annotation]),
  );

  return (
    <div className="border border-line rounded-control p-2 bg-surface/50">
      {/* Header */}
      <div className="flex items-center gap-2 mb-2 pb-1 border-b border-line text-xs">
        {showTimestamps && (
          <span className="text-ink-faint font-mono">
            {formatTimestamp(message.timestamp)}
          </span>
        )}
        <span className={`${directionColor} font-mono`}>
          {message.direction} {formatCANId(message.canId, message.isExtended)} [
          {message.length}]
        </span>
        {decodedMessage && (
          <span className="text-info text-[10px]">
            {decodedMessage.definition?.name}
          </span>
        )}
      </div>

      {/* Hex dump */}
      <div className="grid grid-cols-2 gap-3 text-xs">
        {/* Hex with annotations */}
        <div>
          <div className="text-[10px] text-ink-faint mb-1">Hexadecimal</div>
          <div className="text-ink font-mono space-y-0.5">
            {Array.from(message.data).map((byte, idx) => (
              <div key={idx} className="flex items-center gap-1">
                <span>[{idx}]</span>
                <span>{byte.toString(16).toUpperCase().padStart(2, "0")}</span>
                {annotationMap.has(idx) && (
                  <span className="text-info text-[10px] ml-2">
                    {annotationMap.get(idx)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Binary */}
        <div>
          <div className="text-[10px] text-ink-faint mb-1">Binary</div>
          <div className="text-ink-muted text-[10px] break-all font-mono">
            {formatBinary(message.data, " ")}
          </div>
        </div>

        {/* Decimal */}
        <div>
          <div className="text-[10px] text-ink-faint mb-1">Decimal</div>
          <div className="text-ink font-mono">
            {Array.from(message.data).join(" ")}
          </div>
        </div>

        {/* ASCII */}
        <div>
          <div className="text-[10px] text-ink-faint mb-1">ASCII</div>
          <div className="text-ink font-mono">{formatASCII(message.data)}</div>
        </div>
      </div>
    </div>
  );
});

/**
 * Detailed message view
 */
interface DetailedMessageViewProps {
  message?: CANMessage;
}

function DetailedMessageView({ message }: DetailedMessageViewProps) {
  if (!message) {
    return (
      <div className="p-8 text-center text-ink-faint">
        Select a message to view details
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Message Header */}
      <div className="border-b border-line pb-4">
        <h3 className="text-xl font-bold text-ink mb-2">Message Details</h3>
        <p className="text-sm text-ink-muted">
          {formatTimestamp(message.timestamp, true)}
        </p>
      </div>

      {/* Basic Info */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-surface/50 border border-line rounded-control p-4">
          <div className="text-xs text-ink-faint mb-1">Direction</div>
          <div
            className={`text-lg font-bold ${message.direction === "RX" ? "text-accent" : "text-info"}`}
          >
            {message.direction === "RX" ? "Receive" : "Transmit"}
          </div>
        </div>

        <div className="bg-surface/50 border border-line rounded-control p-4">
          <div className="text-xs text-ink-faint mb-1">CAN ID</div>
          <div className="text-lg font-bold text-ink">
            {formatCANId(message.canId, message.isExtended)}
            <span className="text-sm text-ink-muted ml-2">
              ({message.canId}) {message.isExtended ? "Extended" : "Standard"}
            </span>
          </div>
        </div>

        <div className="bg-surface/50 border border-line rounded-control p-4">
          <div className="text-xs text-ink-faint mb-1">Data Length</div>
          <div className="text-lg font-bold text-ink">
            {message.length} bytes
          </div>
        </div>

        <div className="bg-surface/50 border border-line rounded-control p-4">
          <div className="text-xs text-ink-faint mb-1">Message Type</div>
          <div className="text-lg font-bold text-ink">{message.type}</div>
        </div>
      </div>

      {/* Data Breakdown */}
      <div className="bg-surface/50 border border-line rounded-control p-4">
        <h4 className="text-sm font-semibold text-ink mb-3">Data Breakdown</h4>
        <div className="space-y-4">
          {/* Hex */}
          <div>
            <div className="text-xs text-ink-faint mb-1">Hexadecimal</div>
            <div className="font-mono text-ink bg-ground p-2 rounded-control">
              {formatBytes(message.data, " ")}
            </div>
          </div>

          {/* Binary */}
          <div>
            <div className="text-xs text-ink-faint mb-1">Binary</div>
            <div className="font-mono text-ink bg-ground p-2 rounded-control text-xs break-all">
              {formatBinary(message.data, " ")}
            </div>
          </div>

          {/* Decimal */}
          <div>
            <div className="text-xs text-ink-faint mb-1">Decimal</div>
            <div className="font-mono text-ink bg-ground p-2 rounded-control">
              {Array.from(message.data).join(" ")}
            </div>
          </div>

          {/* ASCII */}
          <div>
            <div className="text-xs text-ink-faint mb-1">
              ASCII (printable characters)
            </div>
            <div className="font-mono text-ink bg-ground p-2 rounded-control">
              {formatASCII(message.data) || "(no printable characters)"}
            </div>
          </div>

          {/* Byte Table */}
          <div>
            <div className="text-xs text-ink-faint mb-2">Byte Breakdown</div>
            <table className="w-full text-sm">
              <thead className="border-b border-line">
                <tr className="text-ink-muted">
                  <th className="text-left py-2">Byte</th>
                  <th className="text-left">Hex</th>
                  <th className="text-left">Decimal</th>
                  <th className="text-left">Binary</th>
                  <th className="text-left">ASCII</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {Array.from(message.data).map((byte, idx) => (
                  <tr key={idx} className="text-ink">
                    <td className="py-2 text-ink-muted">{idx}</td>
                    <td className="font-mono">
                      {byte.toString(16).toUpperCase().padStart(2, "0")}
                    </td>
                    <td>{byte}</td>
                    <td className="font-mono text-xs">
                      {byte.toString(2).padStart(8, "0")}
                    </td>
                    <td className="font-mono">
                      {byte >= 32 && byte <= 126
                        ? String.fromCharCode(byte)
                        : "."}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Error Info */}
      {message.error && (
        <div className="bg-danger/10 border border-danger/30 rounded-control p-4">
          <div className="text-xs text-danger mb-1">Error</div>
          <div className="text-danger">{message.error}</div>
        </div>
      )}
    </div>
  );
}

/**
 * Decoded message row - shows structured field data
 */
interface DecodedMessageRowProps {
  message: CANMessage;
  showTimestamps: boolean;
  decodedMessage?: DecodedMessage;
}

const DecodedMessageRow = React.memo(function DecodedMessageRow({
  message,
  showTimestamps,
  decodedMessage,
}: DecodedMessageRowProps) {
  const directionColor =
    message.direction === "RX" ? "text-accent" : "text-info";

  if (!decodedMessage) {
    return (
      <div className="border border-line rounded-control p-2 bg-surface/50">
        <div className="flex items-center gap-2 mb-2 pb-1 border-b border-line text-xs">
          {showTimestamps && (
            <span className="text-ink-faint font-mono">
              {formatTimestamp(message.timestamp)}
            </span>
          )}
          <span className={`${directionColor} font-mono`}>
            {message.direction} {formatCANId(message.canId, message.isExtended)}{" "}
            [{message.length}]
          </span>
          <span className="text-ink-faint text-[10px]">
            No definition loaded
          </span>
        </div>
        <div className="text-ink-faint text-xs">
          Raw: {formatBytes(message.data, " ")}
        </div>
      </div>
    );
  }

  return (
    <div className="border border-line rounded-control p-3 bg-surface/50 hover:bg-surface-2/50 transition-colors">
      {/* Header */}
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-line">
        <div className="flex items-center gap-2">
          {showTimestamps && (
            <span className="text-ink-faint font-mono text-xs">
              {formatTimestamp(message.timestamp)}
            </span>
          )}
          <span className={`${directionColor} font-mono text-sm font-semibold`}>
            {message.direction} {formatCANId(message.canId, message.isExtended)}
          </span>
          <span className="text-info text-sm font-semibold">
            {decodedMessage.definition?.name}
          </span>
        </div>
        <span className="text-ink-faint text-xs">[{message.length} bytes]</span>
      </div>

      {/* Description */}
      {decodedMessage.definition?.description && (
        <div className="text-ink-muted text-xs mb-3 italic">
          {decodedMessage.definition.description}
        </div>
      )}

      {/* Fields */}
      <div className="space-y-2">
        {Object.entries(decodedMessage.fields).map(([fieldName, field]) => (
          <div
            key={fieldName}
            className={`flex items-center justify-between p-2 rounded-control ${
              field.valid
                ? "bg-surface-2/50"
                : "bg-danger/10 border border-danger/30"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="text-ink text-sm font-medium">{field.name}</span>
              {field.description && (
                <span className="text-ink-faint text-xs">
                  ({field.description})
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`font-mono text-sm ${field.valid ? "text-accent" : "text-danger"}`}
              >
                {formatDecodedField(field, { mark: false })}
              </span>
              {!field.valid && (
                <span
                  className="text-danger text-xs"
                  title="Value out of valid range"
                >
                  <TriangleAlert aria-hidden="true" className="size-3" />
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
});

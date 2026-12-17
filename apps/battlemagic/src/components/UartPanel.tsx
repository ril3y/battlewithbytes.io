"use client";

/**
 * UART Panel Component
 *
 * Provides UART serial monitoring interface for Black Magic Probe
 * Terminal-style interface for serial communication
 */

import React, { useState, useRef, useEffect } from "react";
import { Button, Input } from "@battlewithbytes/ui";
import { useLogStore } from "../lib/stores/LogStore";

interface UartPanelProps {
  isConnected: boolean;
  output?: string[];
  onSendData: (data: string) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
}

export default function UartPanel({
  isConnected,
  output,
  onSendData,
  onConnect,
  onDisconnect,
}: UartPanelProps) {
  const [autoscroll, setAutoscroll] = useState(true);
  const [inputData, setInputData] = useState("");
  const outputRef = useRef<HTMLDivElement>(null);

  // Subscribe to logs from store
  const uartLogs = useLogStore((state) => state.uartLogs);
  // Use props output if provided (legacy), otherwise use store logs
  const displayLogs = output || uartLogs.map((l) => l.text);

  // Auto-scroll output
  useEffect(() => {
    if (autoscroll && outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [displayLogs, autoscroll]);

  const handleSend = () => {
    if (!inputData.trim()) return;
    onSendData(inputData);
    setInputData("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSend();
    }
  };

  return (
    <div className="h-full flex flex-col bg-ground">
      {/* Panel Header */}
      <div className="bg-surface border-b border-line p-3 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-accent font-mono font-semibold">UART</span>
          <span className="text-ink-faint">|</span>
          <span
            className={`text-xs font-mono ${isConnected ? "text-accent" : "text-danger"}`}
          >
            {isConnected ? "Connected" : "Disconnected"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {!isConnected ? (
            <Button
              size="sm"
              variant="outline"
              onClick={onConnect}
              title="Connect to UART port"
            >
              Connect
            </Button>
          ) : (
            <Button
              size="sm"
              variant="danger"
              onClick={onDisconnect}
              title="Disconnect from UART port"
            >
              Disconnect
            </Button>
          )}
          <Button
            size="sm"
            aria-pressed={autoscroll}
            onClick={() => setAutoscroll(!autoscroll)}
            title={autoscroll ? "Disable auto-scroll" : "Enable auto-scroll"}
          >
            {autoscroll ? "Auto-scroll" : "Locked"}
          </Button>
        </div>
      </div>

      {/* Terminal Output */}
      <div
        ref={outputRef}
        className="flex-1 overflow-auto p-4 font-mono text-sm bg-ground"
      >
        {displayLogs.length === 0 ? (
          <div className="text-ink-muted">
            <div className="mb-4">
              <span className="text-accent">BattleMagic UART Monitor</span>
            </div>
            <div className="mb-2 text-ink-faint">
              # Connect using the connection bar above
            </div>
            <div className="mb-2 text-ink-faint">
              # Monitor serial output from your target device
            </div>
            <div className="mt-4 text-xs text-ink-faint">
              Note: Black Magic Probe exposes two serial ports:
            </div>
            <div className="text-xs text-ink-faint">
              - One for GDB debugging (connect in GDB panel)
            </div>
            <div className="text-xs text-ink-faint">
              - One for UART/target serial output (connect here)
            </div>
          </div>
        ) : (
          <div className="text-ink space-y-0">
            {displayLogs.map((line, index) => (
              <div
                key={index}
                className="whitespace-pre-wrap break-words font-mono"
              >
                {line}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Command Input */}
      <div className="bg-surface border-t border-line p-3 flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-accent font-mono">TX:</span>
          <Input
            type="text"
            aria-label="Data to send"
            value={inputData}
            onChange={(e) => setInputData(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type to send data..."
            disabled={!isConnected}
            className="flex-1"
          />
          <Button
            onClick={handleSend}
            disabled={!isConnected || !inputData.trim()}
          >
            Send
          </Button>
        </div>
        <div className="text-xs text-ink-faint mt-2">Press Enter to send</div>
      </div>
    </div>
  );
}

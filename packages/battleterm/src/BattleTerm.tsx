"use client";

/**
 * BattleTerm - Main Component
 * A professional browser-based serial terminal using the Web Serial API
 */

import React, { useState, useRef, useEffect, useCallback } from "react";
import { AppFooter, AppHeader, useLeaveGuard } from "@battlewithbytes/ui";
import ConnectionPanel from "./ConnectionPanel";
import ConfigurationModal from "./ConfigurationModal";
import HelpModal from "./HelpModal";
import TerminalDisplay, { TerminalDisplayRef } from "./TerminalDisplay";
import TerminalInput, { TerminalInputRef } from "./TerminalInput";
import TerminalContextMenu from "./TerminalContextMenu";
import StatusBar from "./StatusBar";
import VersionChecker from "./VersionChecker";
import type {
  SerialConfig,
  TerminalOptions,
  SendOptions,
  TerminalState,
  ConnectionStats,
  ViewMode,
} from "./serialTerminal.types";
import {
  DEFAULT_SERIAL_CONFIG,
  DEFAULT_TERMINAL_OPTIONS,
  DEFAULT_SEND_OPTIONS,
} from "./serialTerminal.types";
import {
  isSerialSupported,
  requestSerialPort,
  openSerialPort,
  closeSerialPort,
  formatDataForSend,
  parseSerialData,
  bytesToHex,
  ESC,
  XON,
  XOFF,
} from "./serialUtils";
import { downloadTerminalLog, formatWithTimestamp } from "./terminalUtils";
import { saveLastConfig, loadLastConfig } from "./configManager";

interface SerialTerminalProps {
  isStandalone?: boolean;
  logo?: string;
}

export default function SerialTerminal({
  isStandalone = false,
  logo,
}: SerialTerminalProps) {
  // Terminal reference
  const terminalRef = useRef<TerminalDisplayRef>(null);

  // Input reference for focusing
  const inputRef = useRef<TerminalInputRef>(null);

  // Line number counter
  const lineNumberRef = useRef<number>(1);

  // Buffer for incomplete lines
  const lineBufferRef = useRef<string>("");

  // View mode ref for real-time access in read loop
  const viewModeRef = useRef<ViewMode>("ascii");

  // Auto-scroll ref for real-time access in read loop
  const autoScrollRef = useRef<boolean>(true);

  // Configuration state
  const [serialConfig, setSerialConfig] = useState<SerialConfig>(
    DEFAULT_SERIAL_CONFIG,
  );
  const [terminalOptions, setTerminalOptions] = useState<TerminalOptions>(
    DEFAULT_TERMINAL_OPTIONS,
  );
  const [sendOptions, setSendOptions] =
    useState<SendOptions>(DEFAULT_SEND_OPTIONS);

  // Connection state
  const [terminalState, setTerminalState] = useState<TerminalState>({
    isConnected: false,
    port: null,
    reader: null,
    writer: null,
    bytesReceived: 0,
    bytesSent: 0,
    connectionTime: 0,
    error: null,
  });

  // Leaving the page drops the serial connection, so ask first.
  useLeaveGuard(terminalState.isConnected);

  // UI state
  const [showTimestamps, setShowTimestamps] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);
  const [showLineNumbers, setShowLineNumbers] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("ascii");

  // Modal state
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);

  // Activity state for TX/RX LEDs
  const [rxActive, setRxActive] = useState(false);
  const [txActive, setTxActive] = useState(false);

  // Context menu state
  const [contextMenuPosition, setContextMenuPosition] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [hasSelection, setHasSelection] = useState(false);

  // Stats state
  const [stats, setStats] = useState<ConnectionStats>({
    bytesReceived: 0,
    bytesSent: 0,
    connectionDuration: 0,
    receiveRate: 0,
    sendRate: 0,
  });

  // Reading flag to prevent multiple read loops
  const isReading = useRef(false);
  const connectionStartTime = useRef<number>(0);
  const statsInterval = useRef<NodeJS.Timeout | null>(null);
  const rxLedTimeout = useRef<NodeJS.Timeout | null>(null);
  const txLedTimeout = useRef<NodeJS.Timeout | null>(null);

  // XON/XOFF software flow control state
  const txPausedRef = useRef(false);
  const pendingDataRef = useRef<Uint8Array[]>([]);

  // Buffer overrun warning rate limiting
  const lastOverrunWarningRef = useRef<number>(0);

  // Load last config on mount
  useEffect(() => {
    const lastConfig = loadLastConfig();
    if (lastConfig) {
      setSerialConfig(lastConfig.serialConfig);
      setTerminalOptions(lastConfig.terminalOptions);
      setSendOptions(lastConfig.sendOptions);
    }
  }, []);

  // Save config when changed
  useEffect(() => {
    if (terminalState.isConnected || serialConfig !== DEFAULT_SERIAL_CONFIG) {
      saveLastConfig(serialConfig, terminalOptions, sendOptions);
    }
  }, [serialConfig, terminalOptions, sendOptions, terminalState.isConnected]);

  // Keep viewModeRef in sync with viewMode state for real-time switching
  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);

  // Keep autoScrollRef in sync with autoScroll state
  useEffect(() => {
    autoScrollRef.current = autoScroll;
  }, [autoScroll]);

  // Update stats periodically
  useEffect(() => {
    if (terminalState.isConnected) {
      statsInterval.current = setInterval(() => {
        const duration = Date.now() - connectionStartTime.current;
        const rxRate = Math.round(
          (terminalState.bytesReceived / duration) * 1000,
        );
        const txRate = Math.round((terminalState.bytesSent / duration) * 1000);

        setStats({
          bytesReceived: terminalState.bytesReceived,
          bytesSent: terminalState.bytesSent,
          connectionDuration: duration,
          receiveRate: rxRate || 0,
          sendRate: txRate || 0,
        });
      }, 1000);
    } else {
      if (statsInterval.current) {
        clearInterval(statsInterval.current);
        statsInterval.current = null;
      }
    }

    return () => {
      if (statsInterval.current) {
        clearInterval(statsInterval.current);
      }
    };
  }, [
    terminalState.isConnected,
    terminalState.bytesReceived,
    terminalState.bytesSent,
  ]);

  // Send data to serial port (used by inline terminal command input)
  const handleCommand = useCallback(
    async (command: string) => {
      if (!terminalState.writer || !terminalState.isConnected) {
        return;
      }

      try {
        const bytes = formatDataForSend(
          command,
          sendOptions.lineEnding,
          sendOptions.sendAsHex,
        );

        // Handle XON/XOFF flow control - queue data if paused
        if (serialConfig.flowControl === "xon-xoff" && txPausedRef.current) {
          pendingDataRef.current.push(bytes);
          // Show queued indicator
          if (sendOptions.localEcho) {
            const echoText = sendOptions.sendAsHex
              ? `[TX HEX QUEUED] ${command}`
              : `> ${command} (queued - flow control)`;
            terminalRef.current?.writeln(`\x1b[33m${echoText}\x1b[0m`);
          }
          return;
        }

        await terminalState.writer.write(bytes);

        // Local echo
        if (sendOptions.localEcho) {
          const echoText = sendOptions.sendAsHex
            ? `[TX HEX] ${command}`
            : `> ${command}`;
          terminalRef.current?.writeln(`\x1b[36m${echoText}\x1b[0m`);
        }

        // Update byte count and trigger TX LED
        setTerminalState((prev) => ({
          ...prev,
          bytesSent: prev.bytesSent + bytes.length,
        }));

        // Blink TX LED - clear any existing timeout first
        if (txLedTimeout.current) {
          clearTimeout(txLedTimeout.current);
        }
        setTxActive(true);
        txLedTimeout.current = setTimeout(() => {
          setTxActive(false);
          txLedTimeout.current = null;
        }, 100);

        if (autoScrollRef.current) {
          terminalRef.current?.scrollToBottom();
        }
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unknown error";
        terminalRef.current?.writeln(`\x1b[31m✗ Send error: ${message}\x1b[0m`);
        setTerminalState((prev) => ({
          ...prev,
          error: `Send error: ${message}`,
        }));
      }
    },
    [terminalState, sendOptions, serialConfig.flowControl],
  );

  // Keyboard shortcuts (Ctrl+C to copy, Ctrl+V to paste, Escape to send ESC)
  useEffect(() => {
    const handleKeyDown = async (e: KeyboardEvent) => {
      // Ctrl+C - Copy selection
      if (e.ctrlKey && e.key === "c" && !e.shiftKey) {
        const selection = terminalRef.current?.getSelection() || "";
        if (selection) {
          e.preventDefault();
          try {
            await navigator.clipboard.writeText(selection);
          } catch (error) {
            console.error("Copy failed:", error);
          }
        }
      }
      // Ctrl+V - Paste into input bar
      else if (e.ctrlKey && e.key === "v" && !e.shiftKey) {
        if (terminalState.isConnected) {
          e.preventDefault();
          try {
            const text = await navigator.clipboard.readText();
            if (text) {
              inputRef.current?.insertText(text);
            }
          } catch (error) {
            console.error("Paste failed:", error);
          }
        }
      }
      // Escape - Send ESC character to serial port (only when connected and no modals open)
      else if (e.key === "Escape") {
        const anyModalOpen = showConfigModal || showHelpModal || contextMenuPosition !== null;
        if (terminalState.isConnected && terminalState.writer && !anyModalOpen) {
          e.preventDefault();
          try {
            const escByte = new Uint8Array([ESC]);
            await terminalState.writer.write(escByte);

            // Visual feedback in terminal (one line per press)
            terminalRef.current?.writeln("\x1b[33mSENT --> [ESC]\x1b[0m");

            // Update byte count and trigger TX LED
            setTerminalState((prev) => ({
              ...prev,
              bytesSent: prev.bytesSent + 1,
            }));

            // Blink TX LED
            if (txLedTimeout.current) {
              clearTimeout(txLedTimeout.current);
            }
            setTxActive(true);
            txLedTimeout.current = setTimeout(() => {
              setTxActive(false);
              txLedTimeout.current = null;
            }, 100);
          } catch (error) {
            console.error("Send ESC failed:", error);
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [terminalState.isConnected, terminalState.writer, handleCommand, showConfigModal, showHelpModal, contextMenuPosition]);

  // Flush pending data when XON received (software flow control)
  const flushPendingData = useCallback(async () => {
    if (!terminalState.writer || pendingDataRef.current.length === 0) return;

    try {
      while (pendingDataRef.current.length > 0 && !txPausedRef.current) {
        const data = pendingDataRef.current.shift();
        if (data) {
          await terminalState.writer.write(data);
        }
      }
    } catch (error) {
      console.error("Error flushing pending data:", error);
    }
  }, [terminalState.writer]);

  // Read from serial port
  const readFromPort = useCallback(
    async (
      port: SerialPort,
      reader: ReadableStreamDefaultReader<Uint8Array>,
    ) => {
      if (isReading.current) return;
      isReading.current = true;

      try {
        while (port.readable && isReading.current) {
          let value: Uint8Array | undefined;
          let done: boolean;

          try {
            const result = await reader.read();
            value = result.value;
            done = result.done;
          } catch (readError) {
            // Handle transient errors like BufferOverrunError
            if (readError instanceof Error) {
              if (readError.name === "BufferOverrunError" ||
                readError.message.includes("BufferOverrun") ||
                readError.message.includes("buffer overrun")) {
                // Rate-limit warnings to once per 2 seconds
                const now = Date.now();
                if (now - lastOverrunWarningRef.current > 2000) {
                  lastOverrunWarningRef.current = now;
                  console.warn("Serial buffer overrun - some data may have been lost");
                  terminalRef.current?.writeln(
                    "\x1b[33m⚠ Buffer overrun - some data may have been lost\x1b[0m"
                  );
                }
                continue; // Try to keep reading
              }
            }
            throw readError; // Re-throw non-recoverable errors
          }

          if (done || !value) {
            break;
          }

          // Handle XON/XOFF software flow control
          let filteredValue = value;
          if (serialConfig.flowControl === "xon-xoff") {
            const filtered: number[] = [];
            for (let i = 0; i < value.length; i++) {
              const byte = value[i];
              if (byte === XOFF) {
                // Pause transmission
                txPausedRef.current = true;
              } else if (byte === XON) {
                // Resume transmission and flush pending data
                txPausedRef.current = false;
                flushPendingData();
              } else {
                filtered.push(byte);
              }
            }
            filteredValue = new Uint8Array(filtered);
          }

          // Skip if all bytes were flow control characters
          if (filteredValue.length === 0) {
            continue;
          }

          // Parse and display data
          const parsed = parseSerialData(filteredValue);

          // In hex mode, show only raw hex bytes (no text processing)
          // Use ref instead of state for real-time mode switching
          if (viewModeRef.current === "hex") {
            const hexStr = bytesToHex(value, {
              uppercase: true,
              separator: " ",
              bytesPerLine: 0,
            });
            terminalRef.current?.write(hexStr + " ");
          } else {
            // ASCII mode: display data immediately
            // Only use line buffering when timestamps or line numbers are enabled
            if (showTimestamps || showLineNumbers) {
              // Buffer-based processing for formatted output
              lineBufferRef.current += parsed.text;

              // Split into lines
              const lines = lineBufferRef.current.split("\n");

              // Keep last incomplete line in buffer
              lineBufferRef.current = lines.pop() || "";

              // Process complete lines with formatting
              if (lines.length > 0) {
                const output =
                  lines
                    .map((line) => {
                      let processedLine = line;

                      // Add timestamp to each complete line
                      if (showTimestamps) {
                        processedLine = formatWithTimestamp(
                          processedLine,
                          parsed.timestamp,
                        );
                      }

                      // Add line number to each complete line
                      if (showLineNumbers) {
                        const lineNum = lineNumberRef.current++;
                        processedLine = `\x1b[2;90m${String(lineNum).padStart(4, " ")}|\x1b[0m ${processedLine}`;
                      }

                      return processedLine;
                    })
                    .join("\n") + "\n"; // Add back the newline

                terminalRef.current?.write(output);
              }
            } else {
              // No formatting needed - write directly for real-time display
              // This ensures prompts without newlines appear immediately
              terminalRef.current?.write(parsed.text);
            }
          }

          if (autoScrollRef.current) {
            terminalRef.current?.scrollToBottom();
          }

          // Update byte count and trigger RX LED
          setTerminalState((prev) => ({
            ...prev,
            bytesReceived: prev.bytesReceived + value.length,
          }));

          // Blink RX LED - clear any existing timeout first
          if (rxLedTimeout.current) {
            clearTimeout(rxLedTimeout.current);
          }
          setRxActive(true);
          rxLedTimeout.current = setTimeout(() => {
            setRxActive(false);
            rxLedTimeout.current = null;
          }, 100);
        }
      } catch (error) {
        if (error instanceof Error && error.name !== "NetworkError") {
          console.error("Read error:", error);
          const errorMessage = error.message;
          setTerminalState((prev) => ({
            ...prev,
            error: `Read error: ${errorMessage}`,
          }));
        }
      } finally {
        isReading.current = false;
      }
    },
    [showTimestamps, showLineNumbers, serialConfig.flowControl, flushPendingData],
  );

  // Connect to serial port
  const handleConnect = useCallback(async () => {
    if (!isSerialSupported()) {
      setTerminalState((prev) => ({
        ...prev,
        error: "Web Serial API not supported in this browser",
      }));
      terminalRef.current?.writeln(
        "\x1b[31mError: Web Serial API not supported\x1b[0m",
      );
      return;
    }

    try {
      // Stop animation and clear terminal
      terminalRef.current?.stopAnimation();
      lineNumberRef.current = 1; // Reset line counter for new connection
      lineBufferRef.current = ""; // Clear line buffer for new connection
      txPausedRef.current = false; // Reset XON/XOFF state
      pendingDataRef.current = []; // Clear any pending data

      const port = await requestSerialPort();
      await openSerialPort(port, serialConfig);

      const reader = port.readable?.getReader();
      const writer = port.writable?.getWriter();

      if (!reader || !writer) {
        throw new Error("Failed to get port streams");
      }

      connectionStartTime.current = Date.now();

      // Start reading IMMEDIATELY to minimize buffer overrun window
      // Don't await - let it run in background
      readFromPort(port, reader);

      setTerminalState({
        isConnected: true,
        port,
        reader,
        writer,
        bytesReceived: 0,
        bytesSent: 0,
        connectionTime: Date.now(),
        error: null,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      setTerminalState((prev) => ({
        ...prev,
        error: message,
      }));
      terminalRef.current?.writeln(
        `\x1b[31m✗ Connection failed: ${message}\x1b[0m`,
      );
    }
  }, [serialConfig, readFromPort]);

  // Disconnect from serial port
  const handleDisconnect = useCallback(async () => {
    // Stop reading immediately
    isReading.current = false;

    // Clear LED timeouts first (sync operation)
    if (rxLedTimeout.current) {
      clearTimeout(rxLedTimeout.current);
      rxLedTimeout.current = null;
    }
    if (txLedTimeout.current) {
      clearTimeout(txLedTimeout.current);
      txLedTimeout.current = null;
    }
    setRxActive(false);
    setTxActive(false);

    // Clear XON/XOFF state
    txPausedRef.current = false;
    pendingDataRef.current = [];

    // Try to cancel reader (with timeout to prevent hanging)
    if (terminalState.reader) {
      try {
        await Promise.race([
          terminalState.reader.cancel(),
          new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 1000))
        ]);
      } catch (e) {
        console.warn('Reader cancel failed or timed out:', e);
      }
    }

    // Release writer lock
    if (terminalState.writer) {
      try {
        terminalState.writer.releaseLock();
      } catch (e) {
        console.warn('Writer release failed:', e);
      }
    }

    // Close port
    if (terminalState.port) {
      try {
        await Promise.race([
          closeSerialPort(terminalState.port),
          new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 2000))
        ]);
      } catch (e) {
        console.warn('Port close failed or timed out:', e);
      }
    }

    // Always update state, even if cleanup had issues
    setTerminalState({
      isConnected: false,
      port: null,
      reader: null,
      writer: null,
      bytesReceived: 0,
      bytesSent: 0,
      connectionTime: 0,
      error: null,
    });
  }, [terminalState]);

  // Terminal controls
  const handleClear = useCallback(() => {
    terminalRef.current?.clear();
    lineNumberRef.current = 1; // Reset line counter
    lineBufferRef.current = ""; // Clear line buffer
  }, []);

  const handleDownloadLog = useCallback(() => {
    const content = terminalRef.current?.getContent() || "";
    downloadTerminalLog(content);
  }, []);

  // Context menu handlers
  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenuPosition({ x: e.clientX, y: e.clientY });

    // Check if there's a selection in the terminal
    const selection = terminalRef.current?.getSelection() || "";
    setHasSelection(selection.length > 0);
  }, []);

  const handleCloseContextMenu = useCallback(() => {
    setContextMenuPosition(null);
  }, []);

  const handleCopy = useCallback(async () => {
    try {
      const selection = terminalRef.current?.getSelection();
      if (selection) {
        await navigator.clipboard.writeText(selection);
      }
    } catch (error) {
      console.error("Copy failed:", error);
    }
  }, []);

  const handlePaste = useCallback(async () => {
    if (!terminalState.isConnected) return;

    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        inputRef.current?.insertText(text);
      }
    } catch (error) {
      console.error("Paste failed:", error);
    }
  }, [terminalState.isConnected]);

  // Toggle view mode
  const handleViewModeToggle = useCallback(() => {
    // Clear line buffer when switching modes to prevent data mixing
    lineBufferRef.current = "";
    setViewMode((prev) => {
      const newMode = prev === "ascii" ? "hex" : "ascii";
      viewModeRef.current = newMode; // Update ref for real-time switching
      return newMode;
    });
  }, []);

  // Browser support check
  if (!isSerialSupported()) {
    return (
      <div
        className={`flex flex-col bg-ground ${isStandalone ? "h-full" : "rounded-panel border border-line"}`}
      >
        <AppHeader
          name="BattleTerm"
          tagline="Browser serial terminal"
          logoSrc={logo}
          backHref={isStandalone ? undefined : null}
        />
        <div className="flex flex-1 items-center justify-center p-8">
          <div
            role="alert"
            className="max-w-md rounded-panel border border-danger/40 bg-danger/10 p-5"
          >
            <h2 className="font-mono text-sm font-semibold text-danger">
              This browser cannot open serial ports
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              BattleTerm needs the Web Serial API. Open this page in Chrome,
              Edge or Opera on a desktop computer.
            </p>
          </div>
        </div>
        <AppFooter hideSiteLink={!isStandalone} />
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col overflow-hidden bg-ground ${isStandalone ? "h-full" : "rounded-panel border border-line"}`}
    >
      {/* Top bar: identity, connection and toolbar */}
      <div className="flex-shrink-0">
        <ConnectionPanel
          isConnected={terminalState.isConnected}
          onConnect={handleConnect}
          onDisconnect={handleDisconnect}
          error={terminalState.error}
          onConfigClick={() => setShowConfigModal(true)}
          onHelpClick={() => setShowHelpModal(true)}
          onClear={handleClear}
          onDownloadLog={handleDownloadLog}
          logo={logo}
          embedded={!isStandalone}
        />
      </div>

      {/* Terminal Display with Context Menu */}
      <div
        className={`bg-black flex-1 min-h-0 overflow-hidden ${isStandalone ? "relative" : ""}`}
        onContextMenu={handleContextMenu}
        onMouseUp={() => {
          // Only focus input if no text is selected (allow text selection)
          const selection = terminalRef.current?.getSelection() || "";
          if (!selection) {
            inputRef.current?.focus();
          }
        }}
      >
        <TerminalDisplay
          ref={terminalRef}
          options={terminalOptions}
          isConnected={terminalState.isConnected}
        />
      </div>

      {/* Terminal Input Area - Fixed at Bottom */}
      <div className="flex-shrink-0">
        <TerminalInput
          ref={inputRef}
          isConnected={terminalState.isConnected}
          onCommand={handleCommand}
        />
      </div>

      {/* Status Bar */}
      <div className="flex-shrink-0">
        <StatusBar
          stats={stats}
          isConnected={terminalState.isConnected}
          viewMode={viewMode}
          onViewModeToggle={handleViewModeToggle}
          rxActive={rxActive}
          txActive={txActive}
          embedded={!isStandalone}
          autoScroll={autoScroll}
          onAutoScrollToggle={() => setAutoScroll((prev) => !prev)}
        />
      </div>

      {/* Configuration Modal */}
      <ConfigurationModal
        isOpen={showConfigModal}
        onClose={() => setShowConfigModal(false)}
        config={serialConfig}
        onChange={setSerialConfig}
        disabled={terminalState.isConnected}
        sendOptions={sendOptions}
        onSendOptionsChange={setSendOptions}
        showTimestamps={showTimestamps}
        onToggleTimestamps={() => setShowTimestamps((prev) => !prev)}
        showLineNumbers={showLineNumbers}
        onToggleLineNumbers={() => setShowLineNumbers((prev) => !prev)}
      />

      {/* Help Modal */}
      <HelpModal
        isOpen={showHelpModal}
        onClose={() => setShowHelpModal(false)}
      />

      {/* Terminal Context Menu */}
      <TerminalContextMenu
        position={contextMenuPosition}
        onClose={handleCloseContextMenu}
        onCopy={handleCopy}
        onPaste={handlePaste}
        onClear={handleClear}
        hasSelection={hasSelection}
      />

      {/* Version Update Checker for PWA */}
      <VersionChecker />
    </div>
  );
}

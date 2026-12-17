"use client";

/**
 * Flash Programmer Component
 *
 * Provides drag & drop interface for programming firmware to target device
 */

import React, { useState, useCallback, useRef } from "react";
import { Check, FolderOpen } from "lucide-react";
import { Button, Checkbox, Panel } from "@battlewithbytes/ui";
import { FileParser, FirmwareData } from "../lib/flash/FileParser";
import type { GdbClient } from "../lib/gdb/GdbClient";

interface FlashProgrammerProps {
  gdbClient: GdbClient | null;
  isConnected: boolean;
  className?: string;
}

interface FlashProgress {
  stage: "idle" | "erasing" | "writing" | "verifying" | "complete" | "error";
  progress: number; // 0-100
  message: string;
  bytesWritten?: number;
  totalBytes?: number;
}

export default function FlashProgrammer({
  gdbClient,
  isConnected,
  className = "",
}: FlashProgrammerProps) {
  const [firmware, setFirmware] = useState<FirmwareData | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [flashProgress, setFlashProgress] = useState<FlashProgress>({
    stage: "idle",
    progress: 0,
    message: "Ready to program",
  });
  const [verifyAfterWrite, setVerifyAfterWrite] = useState(true);
  const [eraseAll, setEraseAll] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle file selection
  const handleFileSelect = useCallback(async (file: File) => {
    try {
      setFlashProgress({
        stage: "idle",
        progress: 0,
        message: `Loading ${file.name}...`,
      });

      const firmwareData = await FileParser.parseFile(file);
      setFirmware(firmwareData);

      // Calculate total size
      const totalSize = firmwareData.segments.reduce(
        (sum, seg) => sum + seg.data.length,
        0,
      );

      setFlashProgress({
        stage: "idle",
        progress: 0,
        message: `Loaded ${file.name} (${formatBytes(totalSize)})`,
        totalBytes: totalSize,
      });
    } catch (error) {
      setFlashProgress({
        stage: "error",
        progress: 0,
        message: `Failed to load file: ${error}`,
      });
    }
  }, []);

  // Drag and drop handlers
  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      const files = Array.from(e.dataTransfer.files);
      if (files.length > 0) {
        const file = files[0];
        if (file.name.match(/\.(hex|bin|elf)$/i)) {
          handleFileSelect(file);
        } else {
          setFlashProgress({
            stage: "error",
            progress: 0,
            message: "Please drop a .hex, .bin, or .elf file",
          });
        }
      }
    },
    [handleFileSelect],
  );

  // File input handler
  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0) {
        handleFileSelect(files[0]);
      }
    },
    [handleFileSelect],
  );

  // Flash programming
  const handleFlash = useCallback(async () => {
    if (!gdbClient || !firmware) return;

    try {
      setFlashProgress({
        stage: "erasing",
        progress: 0,
        message: "Erasing flash memory...",
      });

      // Send monitor commands for flash operations
      if (eraseAll) {
        await gdbClient.sendMonitorCommand("erase_mass");
      }

      setFlashProgress({
        stage: "writing",
        progress: 0,
        message: "Writing firmware...",
        bytesWritten: 0,
        totalBytes: firmware.metadata?.size,
      });

      // Write each segment
      let totalWritten = 0;
      for (const segment of firmware.segments) {
        // Use GDB's memory write command
        await gdbClient.writeMemory(segment.address, segment.data);

        totalWritten += segment.data.length;
        const progress = (totalWritten / (firmware.metadata?.size || 1)) * 100;

        setFlashProgress({
          stage: "writing",
          progress,
          message: `Writing... ${formatBytes(totalWritten)} / ${formatBytes(firmware.metadata?.size || 0)}`,
          bytesWritten: totalWritten,
          totalBytes: firmware.metadata?.size,
        });
      }

      // Verify if requested
      if (verifyAfterWrite) {
        setFlashProgress({
          stage: "verifying",
          progress: 0,
          message: "Verifying firmware...",
        });

        let verified = 0;
        for (const segment of firmware.segments) {
          const readData = await gdbClient.readMemory(
            segment.address,
            segment.data.length,
          );

          // Compare data
          for (let i = 0; i < segment.data.length; i++) {
            if (readData[i] !== segment.data[i]) {
              throw new Error(
                `Verification failed at address 0x${(segment.address + i).toString(16)}`,
              );
            }
          }

          verified += segment.data.length;
          const progress = (verified / (firmware.metadata?.size || 1)) * 100;

          setFlashProgress({
            stage: "verifying",
            progress,
            message: `Verifying... ${formatBytes(verified)} / ${formatBytes(firmware.metadata?.size || 0)}`,
          });
        }
      }

      setFlashProgress({
        stage: "complete",
        progress: 100,
        message: "Programming complete!",
      });

      // Reset the target after programming
      setTimeout(async () => {
        try {
          await gdbClient.reset();
        } catch (error) {
          console.error("Failed to reset target:", error);
        }
      }, 1000);
    } catch (error) {
      setFlashProgress({
        stage: "error",
        progress: 0,
        message: `Flash programming failed: ${error}`,
      });
    }
  }, [gdbClient, firmware, eraseAll, verifyAfterWrite]);

  // Helper function to format bytes
  const formatBytes = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Helper function to format address
  const formatAddress = (addr: number): string => {
    return "0x" + addr.toString(16).toUpperCase().padStart(8, "0");
  };

  const flashBusy =
    flashProgress.stage !== "idle" &&
    flashProgress.stage !== "complete" &&
    flashProgress.stage !== "error";

  return (
    <div className={`flex flex-col h-full bg-ground ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-line">
        <h2 className="font-mono text-sm font-semibold text-accent">
          Flash programmer
        </h2>
        {firmware && (
          <Button
            size="sm"
            onClick={() => {
              setFirmware(null);
              setFlashProgress({
                stage: "idle",
                progress: 0,
                message: "Ready to program",
              });
            }}
          >
            Clear
          </Button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {/* Drop Zone */}
        {!firmware && (
          <div
            className={`border-2 border-dashed rounded-panel p-8 text-center transition-colors ${
              isDragging
                ? "border-accent bg-accent/10"
                : "border-line-strong hover:border-ink-faint"
            }`}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="text-ink-muted flex flex-col items-center">
              <FolderOpen aria-hidden="true" className="size-8 mb-2" />
              <div className="text-sm font-mono mb-2">
                Drop firmware file here
              </div>
              <div className="text-xs text-ink-faint">
                Supports .hex, .bin, and .elf files
              </div>
              <Button size="sm" className="mt-4">
                Browse files
              </Button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".hex,.bin,.elf"
              onChange={handleFileInputChange}
              className="hidden"
              aria-label="Firmware file"
            />
          </div>
        )}

        {/* Firmware Info */}
        {firmware && (
          <div className="space-y-4">
            {/* File Info */}
            <Panel title="File info" bodyClassName="p-3">
              <div className="space-y-1 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-ink-faint">Name:</span>
                  <span className="text-ink">
                    {firmware.metadata?.filename}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-faint">Format:</span>
                  <span className="text-ink">
                    {firmware.format.toUpperCase()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-faint">Size:</span>
                  <span className="text-ink">
                    {formatBytes(firmware.metadata?.size || 0)}
                  </span>
                </div>
                {firmware.entryPoint !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-ink-faint">Entry:</span>
                    <span className="text-ink">
                      {formatAddress(firmware.entryPoint)}
                    </span>
                  </div>
                )}
              </div>
            </Panel>

            {/* Memory Segments */}
            <Panel title="Memory segments" bodyClassName="p-3">
              <div className="space-y-1">
                {firmware.segments.map((segment, i) => (
                  <div
                    key={i}
                    className="flex justify-between text-xs font-mono"
                  >
                    <span className="text-ink-faint">
                      {formatAddress(segment.address)}
                    </span>
                    <span className="text-ink">
                      {formatBytes(segment.data.length)}
                    </span>
                  </div>
                ))}
              </div>
            </Panel>

            {/* Flash Options */}
            <Panel title="Options" bodyClassName="p-3">
              <div className="flex flex-col gap-2">
                <Checkbox
                  label="Verify after write"
                  className="text-xs"
                  checked={verifyAfterWrite}
                  onChange={(e) => setVerifyAfterWrite(e.target.checked)}
                />
                <Checkbox
                  label="Erase entire flash"
                  className="text-xs"
                  checked={eraseAll}
                  onChange={(e) => setEraseAll(e.target.checked)}
                />
              </div>
            </Panel>

            {/* Progress Bar */}
            {flashProgress.stage !== "idle" && (
              <Panel bodyClassName="p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase text-ink-muted">
                    {flashProgress.stage}
                  </span>
                  <span className="text-xs font-mono text-ink">
                    {flashProgress.progress.toFixed(0)}%
                  </span>
                </div>
                <div className="w-full bg-surface-2 rounded-full h-2 mb-2">
                  <div
                    className={`h-2 rounded-full transition-all duration-300 ${
                      flashProgress.stage === "error"
                        ? "bg-danger"
                        : flashProgress.stage === "complete"
                          ? "bg-accent"
                          : "bg-info"
                    }`}
                    style={{ width: `${flashProgress.progress}%` }}
                  />
                </div>
                <div className="text-xs text-ink-muted">
                  {flashProgress.message}
                </div>
              </Panel>
            )}

            {/* Flash Button */}
            <Button
              block
              variant={flashProgress.stage === "error" ? "danger" : "primary"}
              icon={
                isConnected && flashProgress.stage === "complete" ? (
                  <Check aria-hidden="true" />
                ) : undefined
              }
              onClick={handleFlash}
              disabled={!isConnected || flashBusy}
            >
              {!isConnected
                ? "Connect to target"
                : flashProgress.stage === "complete"
                  ? "Programming complete"
                  : flashProgress.stage === "error"
                    ? "Retry programming"
                    : flashProgress.stage !== "idle"
                      ? "Programming..."
                      : "Flash target"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

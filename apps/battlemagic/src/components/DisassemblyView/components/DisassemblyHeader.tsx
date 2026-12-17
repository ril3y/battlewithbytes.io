"use client";

/**
 * DisassemblyHeader Component
 *
 * Toolbar/header for the disassembly view containing:
 * - View mode toggle (Linear/Graph buttons)
 * - Address navigation controls (input, Go button, Go to PC)
 * - Refresh button
 * - Back/Forward navigation buttons
 * - Follow PC checkbox
 * - Show Bytes checkbox (linear view only)
 * - Bytes to Read dropdown
 */

import React from "react";
import { ArrowLeft, ArrowRight, RefreshCw } from "lucide-react";
import {
  Button,
  Checkbox,
  IconButton,
  Input,
  Select,
} from "@battlewithbytes/ui";
import type { ViewMode } from "../types";
import type { UseDisassemblyNavigationReturn } from "../../../lib/hooks/useDisassemblyNavigation";

export interface DisassemblyHeaderProps {
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  addressInput: string;
  setAddressInput: (value: string) => void;
  handleGoTo: () => void;
  handleGoToPC: () => void;
  handleRefresh: () => void;
  navigation: UseDisassemblyNavigationReturn;
  showBytes: boolean;
  setShowBytes: (value: boolean) => void;
  showArgAnnotations?: boolean;
  setShowArgAnnotations?: (value: boolean) => void;
  bytesToRead: number;
  setBytesToRead: (value: number) => void;
  isConnected: boolean;
  programCounter?: number;
  isLoading: boolean;
}

export function DisassemblyHeader({
  viewMode,
  setViewMode,
  addressInput,
  setAddressInput,
  handleGoTo,
  handleGoToPC,
  handleRefresh,
  navigation,
  showBytes,
  setShowBytes,
  showArgAnnotations = true,
  setShowArgAnnotations,
  bytesToRead,
  setBytesToRead,
  isConnected,
  programCounter,
  isLoading,
}: DisassemblyHeaderProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface p-2">
      <Button
        size="xs"
        icon={<RefreshCw aria-hidden="true" />}
        onClick={handleRefresh}
        disabled={!isConnected || isLoading}
      >
        Refresh
      </Button>

      {/* Navigation buttons */}
      <div className="flex items-center gap-1">
        <IconButton
          size="xs"
          label="Back (Backspace or Left Arrow)"
          onClick={navigation.navigateBack}
          disabled={!navigation.canGoBack}
        >
          <ArrowLeft aria-hidden="true" />
        </IconButton>
        <IconButton
          size="xs"
          label="Forward (Right Arrow)"
          onClick={navigation.navigateForward}
          disabled={!navigation.canGoForward}
        >
          <ArrowRight aria-hidden="true" />
        </IconButton>
        <Button
          size="xs"
          onClick={() => {
            setAddressInput("0x0");
            handleGoTo();
          }}
          disabled={!isConnected || isLoading}
          title="Go to 0x0 (Vector Table)"
        >
          0x0
        </Button>
      </div>

      <div className="flex items-center gap-1">
        <Input
          controlSize="sm"
          type="text"
          aria-label="Address"
          value={addressInput}
          onChange={(e) => setAddressInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              handleGoTo();
            }
          }}
          placeholder="Address"
          className="w-28"
        />
        <Button
          size="xs"
          onClick={handleGoTo}
          disabled={!isConnected || isLoading}
        >
          Go
        </Button>
      </div>

      <Button
        size="xs"
        onClick={handleGoToPC}
        disabled={!isConnected || !programCounter || isLoading}
      >
        Go to PC
      </Button>

      {/* View Mode Tabs */}
      <div className="ml-4 flex items-center gap-1">
        <Button
          size="xs"
          variant="ghost"
          aria-pressed={viewMode === "linear"}
          onClick={() => setViewMode("linear")}
        >
          Linear
        </Button>
        <Button
          size="xs"
          variant="ghost"
          aria-pressed={viewMode === "graph"}
          onClick={() => setViewMode("graph")}
        >
          Graph
        </Button>
      </div>

      <div className="ml-auto flex items-center gap-3">
        {viewMode === "linear" && (
          <>
            <Checkbox
              label="Show bytes"
              className="text-xs text-ink-muted"
              checked={showBytes}
              onChange={(e) => setShowBytes(e.target.checked)}
            />
            {setShowArgAnnotations && (
              <Checkbox
                label="Show args"
                className="text-xs text-ink-muted"
                checked={showArgAnnotations}
                onChange={(e) => setShowArgAnnotations(e.target.checked)}
              />
            )}
          </>
        )}

        <Select
          controlSize="sm"
          aria-label="Bytes to read"
          wrapperClassName="w-28"
          value={bytesToRead}
          onChange={(e) => setBytesToRead(parseInt(e.target.value))}
        >
          <option value="128">128 bytes</option>
          <option value="256">256 bytes</option>
          <option value="512">512 bytes</option>
          <option value="1024">1KB</option>
          <option value="2048">2KB</option>
          <option value="4096">4KB</option>
          <option value="8192">8KB</option>
        </Select>
      </div>
    </div>
  );
}

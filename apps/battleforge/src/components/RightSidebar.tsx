"use client";

import { useState, useCallback } from "react";
import { PlatformCard } from "./PlatformCard";
import { ToolchainStatus } from "./ToolchainStatus";
import { LibraryPanel } from "./LibraryPanel";
import { WasmManagerPanel } from "./WasmManagerPanel";
import type { SelectedPlatform, ToolchainState } from "../lib/platform/types";
import type { ResizingType } from "../lib/hooks/useResizablePanels";

export type RightSidebarTab = "platform" | "libraries" | "toolchains";

interface ProjectPlatform {
  platformId: string;
  familyId: string;
  deviceId: string;
  architecture?: string;
}

interface RightSidebarProps {
  width: number;
  isResizing: ResizingType;
  onResizeStart: (type: ResizingType, e: React.MouseEvent) => void;

  // Platform tab
  selectedPlatform: SelectedPlatform | null;
  projectPlatform?: ProjectPlatform | null;
  toolchainState: ToolchainState;
  onPlatformClick: () => void;

  // Libraries tab
  onLog: (
    message: string,
    type?: "info" | "success" | "error" | "warning",
  ) => void;
  onLibraryFilesChanged: (files: Map<string, Uint8Array>) => void;
  onLibraryUninstalled: (name: string) => void;

  // External tab control (optional)
  activeTab?: RightSidebarTab;
  onTabChange?: (tab: RightSidebarTab) => void;
}

export function RightSidebar({
  width,
  isResizing,
  onResizeStart,
  selectedPlatform,
  projectPlatform,
  toolchainState,
  onPlatformClick,
  onLog,
  onLibraryFilesChanged,
  onLibraryUninstalled,
  activeTab: externalActiveTab,
  onTabChange,
}: RightSidebarProps) {
  const [internalTab, setInternalTab] = useState<RightSidebarTab>("platform");

  // Use external control if provided, otherwise use internal state
  const activeTab = externalActiveTab ?? internalTab;
  const handleTabChange = useCallback(
    (tab: RightSidebarTab) => {
      if (onTabChange) {
        onTabChange(tab);
      } else {
        setInternalTab(tab);
      }
    },
    [onTabChange],
  );

  return (
    <div className="sidebar-right" style={{ width }}>
      <div
        className={`resize-handle-h resize-handle-right ${isResizing === "right" ? "resizing" : ""}`}
        onMouseDown={(e) => onResizeStart("right", e)}
      />

      {/* Sidebar Tabs */}
      <div className="sidebar-tabs">
        <button
          type="button"
          data-ui="button"
          aria-pressed={activeTab === "platform"}
          className={`sidebar-tab ${activeTab === "platform" ? "active" : ""}`}
          onClick={() => handleTabChange("platform")}
        >
          Platform
        </button>
        <button
          type="button"
          data-ui="button"
          aria-pressed={activeTab === "libraries"}
          className={`sidebar-tab ${activeTab === "libraries" ? "active" : ""}`}
          onClick={() => handleTabChange("libraries")}
        >
          Libraries
        </button>
        <button
          type="button"
          data-ui="button"
          aria-pressed={activeTab === "toolchains"}
          className={`sidebar-tab ${activeTab === "toolchains" ? "active" : ""}`}
          onClick={() => handleTabChange("toolchains")}
        >
          Toolchains
        </button>
      </div>

      {/* Platform Tab Content */}
      {activeTab === "platform" && (
        <>
          <PlatformCard
            selectedPlatform={selectedPlatform}
            projectPlatform={projectPlatform}
            onClick={onPlatformClick}
          />
          <ToolchainStatus state={toolchainState} />
        </>
      )}

      {/* Libraries Tab Content */}
      {activeTab === "libraries" && (
        <div className="library-panel-container">
          <LibraryPanel
            platformId={
              selectedPlatform?.platformId as
                | "stm32"
                | "esp32"
                | "nrf"
                | "rp2040"
                | undefined
            }
            architecture={
              selectedPlatform?.family.architecture as
                | "cortex-m0"
                | "cortex-m0+"
                | "cortex-m3"
                | "cortex-m4"
                | "cortex-m4f"
                | "cortex-m7"
                | "cortex-m7f"
                | undefined
            }
            onLog={onLog}
            onLibraryFilesChanged={onLibraryFilesChanged}
            onLibraryUninstalled={onLibraryUninstalled}
          />
        </div>
      )}

      {/* Toolchains Tab Content */}
      {activeTab === "toolchains" && (
        <div className="library-panel-container">
          <WasmManagerPanel onLog={onLog} />
        </div>
      )}

      <style jsx>{`
        .sidebar-right {
          grid-area: sidebar-right;
          background: var(--color-surface);
          padding: 12px;
          padding-top: 0;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 12px;
          position: relative;
        }

        .sidebar-tabs {
          display: flex;
          gap: 4px;
          padding: 8px 0;
          border-bottom: 1px solid var(--color-line);
          margin-bottom: 4px;
          position: sticky;
          top: 0;
          background: var(--color-surface);
          z-index: 5;
        }

        .sidebar-tab {
          flex: 1;
          padding: 8px 12px;
          background: transparent;
          border: 1px solid transparent;
          border-radius: var(--radius-control);
          color: var(--color-ink-muted);
          font-family: var(--font-mono);
          font-size: 0.8rem;
          font-weight: 500;
          cursor: pointer;
        }

        .sidebar-tab:hover {
          background: var(--color-surface-2);
          color: var(--color-ink);
        }

        .sidebar-tab.active {
          background: var(--color-surface-3);
          border-color: var(--color-line-strong);
          color: var(--color-accent);
        }

        .library-panel-container {
          flex: 1;
          min-height: 0;
          margin: -12px;
          margin-top: 0;
        }

        .resize-handle-h {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 6px;
          background: transparent;
          cursor: ew-resize;
          z-index: 10;
        }

        .resize-handle-right {
          left: 0;
        }

        .resize-handle-h:hover {
          background: var(--color-info);
          opacity: 0.4;
        }

        .resize-handle-h.resizing {
          background: var(--color-accent);
          opacity: 0.4;
        }
      `}</style>
    </div>
  );
}

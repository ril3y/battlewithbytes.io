"use client";

import { FileExplorer } from "./FileExplorer";
import type { ResizingType } from "../lib/hooks/useResizablePanels";

interface LeftSidebarProps {
  width: number;
  isResizing: ResizingType;
  onResizeStart: (type: ResizingType, e: React.MouseEvent) => void;
  onFileSelect: (path: string, content: string | Uint8Array) => void;
}

export function LeftSidebar({
  width,
  isResizing,
  onResizeStart,
  onFileSelect,
}: LeftSidebarProps) {
  return (
    <div className="sidebar-left" style={{ width }}>
      <FileExplorer onFileSelect={onFileSelect} />
      <div
        className={`resize-handle-h resize-handle-left ${isResizing === "left" ? "resizing" : ""}`}
        onMouseDown={(e) => onResizeStart("left", e)}
      />

      <style jsx>{`
        .sidebar-left {
          grid-area: sidebar-left;
          background: var(--color-surface);
          overflow: hidden;
          position: relative;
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

        .resize-handle-left {
          right: 0;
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

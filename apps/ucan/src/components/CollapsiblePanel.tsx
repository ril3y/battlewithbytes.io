"use client";

/**
 * Collapsible Panel Component
 *
 * Reusable panel with expand/collapse functionality
 */

import React, { useId, useState, ReactNode } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Panel } from "@battlewithbytes/ui";

interface CollapsiblePanelProps {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
  defaultCollapsed?: boolean;
  headerActions?: ReactNode;
}

export default function CollapsiblePanel({
  title,
  icon,
  children,
  defaultCollapsed = false,
  headerActions,
}: CollapsiblePanelProps) {
  const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed);
  const bodyId = useId();
  const Chevron = isCollapsed ? ChevronRight : ChevronDown;

  return (
    <Panel flush className="overflow-hidden">
      <div className="flex min-h-10 items-center gap-2 px-3">
        <button
          type="button"
          data-ui="button"
          aria-expanded={!isCollapsed}
          aria-controls={bodyId}
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 py-2 text-left font-mono text-sm font-semibold text-ink hover:text-accent"
        >
          <Chevron
            aria-hidden="true"
            className="size-4 shrink-0 text-ink-faint"
          />
          {icon}
          <span className="truncate">{title}</span>
        </button>
        {!isCollapsed && headerActions}
      </div>

      {!isCollapsed && (
        <div id={bodyId} className="px-4 pb-4">
          {children}
        </div>
      )}
    </Panel>
  );
}

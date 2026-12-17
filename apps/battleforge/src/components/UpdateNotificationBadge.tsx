"use client";

import { useState, useEffect, useCallback } from "react";
import {
  WasmManager,
  type UpdateNotification,
  type CompilerId,
} from "../lib/wasm";
import { ChevronDown } from "lucide-react";
import { Button } from "@battlewithbytes/ui";

interface UpdateNotificationBadgeProps {
  onOpenWasmManager?: () => void;
}

export function UpdateNotificationBadge({
  onOpenWasmManager,
}: UpdateNotificationBadgeProps) {
  const [notifications, setNotifications] = useState<UpdateNotification[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isUpdating, setIsUpdating] = useState<Set<string>>(new Set());

  // Defined before the effect below so it can be listed as a dependency
  // without hitting the const TDZ during render. It has no dependencies of its
  // own, so its identity is stable and the effect still runs only on mount.
  const checkForUpdates = useCallback(async () => {
    try {
      const updates = await WasmManager.checkForUpdates();
      setNotifications(updates);
    } catch (e) {
      console.error("[UpdateNotificationBadge] Failed to check updates:", e);
    }
  }, []);

  useEffect(() => {
    // Check for updates on mount
    checkForUpdates();

    // Subscribe to update events
    const unsubscribe = WasmManager.subscribe((event) => {
      if (event.type === "update_available") {
        setNotifications(event.notifications);
      } else if (event.type === "download_complete") {
        // Remove notification for downloaded compiler
        setNotifications((prev) =>
          prev.filter((n) => n.id !== event.compilerId),
        );
        setIsUpdating((prev) => {
          const next = new Set(prev);
          next.delete(event.compilerId);
          return next;
        });
      }
    });

    // Check for updates periodically (every 30 minutes)
    const interval = setInterval(checkForUpdates, 30 * 60 * 1000);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, [checkForUpdates]);

  const handleUpdateOne = useCallback(
    async (notification: UpdateNotification) => {
      if (notification.type !== "compiler") return;

      const compilerId = notification.id as CompilerId;
      setIsUpdating((prev) => new Set(prev).add(compilerId));

      try {
        await WasmManager.downloadCompiler(compilerId);
      } catch (e) {
        console.error("[UpdateNotificationBadge] Update failed:", e);
        setIsUpdating((prev) => {
          const next = new Set(prev);
          next.delete(compilerId);
          return next;
        });
      }
    },
    [],
  );

  const handleUpdateAll = useCallback(async () => {
    for (const notification of notifications) {
      if (notification.type === "compiler") {
        await handleUpdateOne(notification);
      }
    }
  }, [notifications, handleUpdateOne]);

  const formatBytes = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  if (notifications.length === 0) {
    return null;
  }

  return (
    <div className="relative">
      {/* Badge Button */}
      <Button
        size="sm"
        variant="secondary"
        onClick={() => setIsExpanded(!isExpanded)}
        aria-expanded={isExpanded}
        className="border-warn/60 text-warn"
      >
        <span className="inline-flex size-4 items-center justify-center rounded-full bg-warn text-[11px] font-bold text-ground">
          {notifications.length}
        </span>
        <span>Update{notifications.length > 1 ? "s" : ""} available</span>
        <ChevronDown
          aria-hidden="true"
          className={isExpanded ? "rotate-180" : undefined}
        />
      </Button>

      {/* Dropdown */}
      {isExpanded && (
        <>
          {/* Backdrop */}
          <div
            onClick={() => setIsExpanded(false)}
            className="fixed inset-0 z-[99]"
          />

          {/* Dropdown Content */}
          <div className="absolute right-0 top-[calc(100%+8px)] z-[100] w-80 overflow-hidden rounded-panel border border-line-strong bg-surface">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-line bg-surface-2 px-4 py-3">
              <span className="font-mono text-sm font-semibold text-ink">
                Available updates
              </span>
              {notifications.length > 1 && (
                <Button
                  size="xs"
                  variant="secondary"
                  onClick={handleUpdateAll}
                  disabled={isUpdating.size > 0}
                >
                  Update all
                </Button>
              )}
            </div>

            {/* Notification List */}
            <div className="max-h-[300px] overflow-auto">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className="flex items-start justify-between border-b border-line px-4 py-3"
                >
                  <div className="flex-1">
                    <div className="mb-1 flex items-center gap-2">
                      <span
                        className={`rounded-control bg-surface-3 px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                          notification.type === "compiler"
                            ? "text-info"
                            : "text-accent"
                        }`}
                      >
                        {notification.type}
                      </span>
                      <span className="font-mono text-[13px] font-medium text-ink">
                        {notification.id}
                      </span>
                    </div>

                    <div className="font-mono text-xs text-ink-muted">
                      v{notification.currentVersion} → v
                      {notification.availableVersion}
                    </div>

                    <div className="mt-1 text-[11px] text-ink-faint">
                      Download size: {formatBytes(notification.size)}
                    </div>

                    {notification.message && (
                      <div className="mt-1 text-[11px] italic text-ink-muted">
                        {notification.message}
                      </div>
                    )}
                  </div>

                  <Button
                    size="xs"
                    variant="secondary"
                    onClick={() => handleUpdateOne(notification)}
                    disabled={isUpdating.has(notification.id)}
                    className="ml-3"
                  >
                    {isUpdating.has(notification.id) ? "Updating..." : "Update"}
                  </Button>
                </div>
              ))}
            </div>

            {/* Footer */}
            {onOpenWasmManager && (
              <div className="border-t border-line bg-surface-2 px-4 py-2">
                <Button
                  size="sm"
                  variant="ghost"
                  block
                  onClick={() => {
                    setIsExpanded(false);
                    onOpenWasmManager();
                  }}
                >
                  Open WASM manager
                </Button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

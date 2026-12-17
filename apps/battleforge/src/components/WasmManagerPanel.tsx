"use client";

import { useState, useCallback, useEffect } from "react";
import {
  WasmManager,
  type CompilerInfo,
  type StorageStats,
  type DownloadProgress,
  type CompilerId,
} from "../lib/wasm";
import { Badge, Button } from "@battlewithbytes/ui";
import type { BadgeTone } from "@battlewithbytes/ui";
import { HeaderCache } from "../lib/platform/HeaderCache";

interface WasmManagerPanelProps {
  onLog?: (
    message: string,
    type?: "info" | "success" | "error" | "warning",
  ) => void;
}

// Singleton header cache instance
const headerCache = new HeaderCache();

export function WasmManagerPanel({ onLog }: WasmManagerPanelProps) {
  const [compilers, setCompilers] = useState<CompilerInfo[]>([]);
  const [storageStats, setStorageStats] = useState<StorageStats | null>(null);
  const [headerCacheSize, setHeaderCacheSize] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<
    Map<CompilerId, DownloadProgress>
  >(new Map());

  // Load compiler info on mount
  useEffect(() => {
    loadCompilerInfo();

    // Subscribe to manager events
    const unsubscribe = WasmManager.subscribe((event) => {
      switch (event.type) {
        case "download_progress":
          setDownloadProgress((prev) => {
            const next = new Map(prev);
            next.set(event.compilerId, event.progress);
            return next;
          });
          break;
        case "download_complete":
        case "download_error":
        case "compiler_removed":
          setDownloadProgress((prev) => {
            const next = new Map(prev);
            next.delete(event.compilerId);
            return next;
          });
          loadCompilerInfo();
          break;
        case "storage_changed":
          setStorageStats(event.stats);
          break;
      }
    });

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only init + WasmManager subscription. `loadCompilerInfo` depends on the `onLog` prop, which callers pass as an inline closure; adding it would tear down and re-create the subscription (and re-fetch every compiler info) on every parent render.
  }, []);

  const loadCompilerInfo = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const [compilerInfos, stats, headerSize] = await Promise.all([
        WasmManager.getAllCompilerInfos(),
        WasmManager.getStorageStats(),
        headerCache.getTotalSize(),
      ]);

      setCompilers(compilerInfos);
      setStorageStats(stats);
      setHeaderCacheSize(headerSize);
    } catch (e) {
      const message =
        e instanceof Error ? e.message : "Failed to load compilers";
      setError(message);
      onLog?.(message, "error");
    } finally {
      setIsLoading(false);
    }
  }, [onLog]);

  const handleDownload = useCallback(
    async (compilerId: CompilerId) => {
      try {
        onLog?.(`Downloading ${compilerId}...`, "info");
        await WasmManager.downloadCompiler(compilerId);
        onLog?.(`${compilerId} downloaded successfully`, "success");
      } catch (e) {
        const message = e instanceof Error ? e.message : "Download failed";
        onLog?.(message, "error");
      }
    },
    [onLog],
  );

  const handleRemove = useCallback(
    async (compilerId: CompilerId) => {
      try {
        onLog?.(`Removing ${compilerId}...`, "info");
        await WasmManager.removeCompiler(compilerId);
        onLog?.(`${compilerId} removed`, "success");
      } catch (e) {
        const message = e instanceof Error ? e.message : "Remove failed";
        onLog?.(message, "error");
      }
    },
    [onLog],
  );

  const handleCheckUpdates = useCallback(async () => {
    try {
      WasmManager.clearManifestCache();
      await loadCompilerInfo();
      onLog?.("Checked for updates", "info");
    } catch {
      onLog?.("Failed to check for updates", "error");
    }
  }, [loadCompilerInfo, onLog]);

  const handleClearHeaderCache = useCallback(async () => {
    try {
      onLog?.("Clearing header cache...", "info");
      await headerCache.clear();
      setHeaderCacheSize(0);
      onLog?.(
        "Header cache cleared. Headers will be re-downloaded on next compile.",
        "success",
      );
    } catch (e) {
      const message =
        e instanceof Error ? e.message : "Failed to clear header cache";
      onLog?.(message, "error");
    }
  }, [onLog]);

  const formatBytes = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  return (
    <div className="wasm-manager-panel flex h-full flex-col bg-surface text-[13px] text-ink">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-line p-3">
        <div>
          <h3 className="m-0 font-mono text-sm font-semibold">
            Compiler toolchains
          </h3>
          <div className="mt-1 text-[11px] text-ink-muted">
            Manage WASM compiler downloads
          </div>
        </div>
        <Button
          size="sm"
          variant="secondary"
          onClick={handleCheckUpdates}
          disabled={isLoading}
        >
          Check for updates
        </Button>
      </div>

      {/* Storage Stats */}
      {storageStats && (
        <div className="border-b border-line bg-surface-2 px-3 py-2 text-xs">
          <div className="mb-2 flex items-center gap-4">
            <span>
              <strong>Compiler storage:</strong>{" "}
              {formatBytes(storageStats.used)}
            </span>
            {storageStats.quota > 0 && (
              <span className="text-ink-muted">
                / {formatBytes(storageStats.quota)} available
              </span>
            )}
          </div>
          <div className="flex items-center justify-between">
            <span>
              <strong>Header cache:</strong> {formatBytes(headerCacheSize)}
            </span>
            {headerCacheSize > 0 && (
              <Button
                size="xs"
                variant="secondary"
                onClick={handleClearHeaderCache}
              >
                Clear headers
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-surface-2 px-3 py-2 text-xs text-danger">
          {error}
        </div>
      )}

      {/* Compiler List */}
      <div className="flex-1 overflow-auto p-3">
        {isLoading && compilers.length === 0 && (
          <div className="p-5 text-center text-ink-muted">
            Loading compilers...
          </div>
        )}

        {compilers.map((compiler) => (
          <CompilerCard
            key={compiler.id}
            compiler={compiler}
            progress={downloadProgress.get(compiler.id)}
            onDownload={() => handleDownload(compiler.id)}
            onRemove={() => handleRemove(compiler.id)}
            formatBytes={formatBytes}
          />
        ))}
      </div>
    </div>
  );
}

// Compiler card component
function CompilerCard({
  compiler,
  progress,
  onDownload,
  onRemove,
  formatBytes,
}: {
  compiler: CompilerInfo;
  progress?: DownloadProgress;
  onDownload: () => void;
  onRemove: () => void;
  formatBytes: (bytes: number) => string;
}) {
  const isDownloading = compiler.state === "downloading" || !!progress;
  const isInstalled =
    compiler.state === "installed" || compiler.state === "update_available";
  const hasUpdate = compiler.state === "update_available";
  const isComingSoon =
    (compiler.available as Record<string, unknown> | undefined)?.status ===
    "coming_soon";

  return (
    <div
      className={`mb-2 rounded-control border bg-surface-2 p-3 ${hasUpdate ? "border-warn" : "border-line"}`}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="font-bold">{compiler.name}</span>
            <StatusBadge state={compiler.state} hasUpdate={hasUpdate} />
          </div>

          <div className="my-1 text-xs text-ink-muted">
            {compiler.description}
          </div>

          {/* Version info */}
          <div className="mt-1.5 text-[11px]">
            {compiler.installed && (
              <span>
                Installed: v{compiler.installed.version} (
                {formatBytes(compiler.installed.size)})
              </span>
            )}
            {hasUpdate && compiler.available && (
              <span className="ml-2 text-warn">
                → v{compiler.available.version} available
              </span>
            )}
            {!compiler.installed && compiler.available && !isComingSoon && (
              <span className="text-ink-muted">
                v{compiler.available.version} (
                {formatBytes(compiler.available.size)})
              </span>
            )}
          </div>

          {/* Supported architectures */}
          {compiler.available && (
            <div className="mt-2 flex flex-wrap gap-1">
              {compiler.available.architectures.map((arch) => (
                <Badge key={arch} tone="info">
                  {arch}
                </Badge>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="ml-3 flex flex-col gap-1">
          {!isInstalled && !isDownloading && !isComingSoon && (
            <Button size="sm" variant="secondary" onClick={onDownload}>
              Download
            </Button>
          )}

          {isComingSoon && <Badge>Coming soon</Badge>}

          {hasUpdate && !isDownloading && (
            <Button size="sm" variant="outline" onClick={onDownload}>
              Update
            </Button>
          )}

          {isInstalled && (
            <Button size="sm" variant="danger" onClick={onRemove}>
              Remove
            </Button>
          )}
        </div>
      </div>

      {/* Download Progress */}
      {isDownloading && progress && (
        <div className="mt-3">
          <div className="mb-1 flex justify-between text-[11px]">
            <span>{progress.message}</span>
            <span>{progress.percentage}%</span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-sm bg-line">
            <div
              className="h-full bg-accent"
              style={{ width: `${progress.percentage}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

// Status badge component
// `hasUpdate` stays in the props contract for callers, but is not read here:
// the "update available" case is already carried by `state`.
function StatusBadge({ state }: { state: string; hasUpdate: boolean }) {
  let tone: BadgeTone;
  let label: string;

  switch (state) {
    case "installed":
      tone = "accent";
      label = "Installed";
      break;
    case "update_available":
      tone = "warn";
      label = "Update available";
      break;
    case "downloading":
      tone = "info";
      label = "Downloading";
      break;
    case "error":
      tone = "danger";
      label = "Error";
      break;
    default:
      tone = "neutral";
      label = "Not installed";
  }

  return <Badge tone={tone}>{label}</Badge>;
}

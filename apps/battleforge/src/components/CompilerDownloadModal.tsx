"use client";

import { useState, useCallback, useEffect } from "react";
import {
  WasmManager,
  type DownloadProgress,
  getCompilerDisplayInfo,
} from "../lib/wasm";
import { Button, Dialog } from "@battlewithbytes/ui";
import type { Architecture } from "../lib/platform/types";

interface CompilerDownloadModalProps {
  isOpen: boolean;
  architecture: Architecture;
  onClose: () => void;
  onDownloadComplete: () => void;
  onSkip?: () => void;
}

export function CompilerDownloadModal({
  isOpen,
  architecture,
  onClose,
  onDownloadComplete,
  onSkip,
}: CompilerDownloadModalProps) {
  const [progress, setProgress] = useState<DownloadProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const compilerId = WasmManager.getCompilerIdForArchitecture(architecture);
  const compilerInfo = getCompilerDisplayInfo(compilerId);

  useEffect(() => {
    // Reset state when modal opens
    if (isOpen) {
      setProgress(null);
      setError(null);
      setIsDownloading(false);
    }
  }, [isOpen]);

  const handleDownload = useCallback(async () => {
    try {
      setIsDownloading(true);
      setError(null);

      await WasmManager.ensureCompiler(compilerId, (p) => {
        setProgress(p);
      });

      onDownloadComplete();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Download failed");
      setIsDownloading(false);
    }
  }, [compilerId, onDownloadComplete]);

  const formatBytes = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      // A download cannot be abandoned half way: it still completes.
      dismissible={!isDownloading}
      size="sm"
      title="Compiler required"
      description={
        <>
          The selected platform requires the{" "}
          <strong>{compilerInfo.name}</strong> compiler.
        </>
      }
      footer={
        <>
          {onSkip && !isDownloading && (
            <Button variant="ghost" onClick={onSkip}>
              Skip for now
            </Button>
          )}
          <Button onClick={onClose} disabled={isDownloading}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleDownload}
            loading={isDownloading}
          >
            {isDownloading ? "Downloading..." : "Download compiler"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="rounded-control bg-surface-2 p-3">
          <div className="mb-1 font-semibold text-ink">{compilerInfo.name}</div>
          <div className="mb-2 text-xs text-ink-muted">
            {compilerInfo.description}
          </div>
          <div className="flex flex-wrap gap-1">
            {compilerInfo.architectures.map((arch) => (
              <span
                key={arch}
                className="rounded-control bg-info/15 px-1.5 py-0.5 text-[10px] text-info"
              >
                {arch}
              </span>
            ))}
          </div>
        </div>

        {progress && (
          <div>
            <div className="mb-1 flex justify-between text-xs text-ink-muted">
              <span>{progress.message}</span>
              <span>
                {progress.percentage}%
                {progress.total > 0 && ` (${formatBytes(progress.current)})`}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
              <div
                className="h-full bg-accent transition-[width] duration-200"
                style={{ width: `${progress.percentage}%` }}
              />
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-control border border-danger/50 bg-danger/10 px-3 py-2 text-xs text-danger"
          >
            {error}
          </div>
        )}
      </div>
    </Dialog>
  );
}

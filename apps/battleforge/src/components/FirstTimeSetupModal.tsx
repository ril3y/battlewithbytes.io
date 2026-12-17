"use client";

import { useState, useEffect, useCallback } from "react";
import { AlertTriangle, ArrowDown, Check, Circle, X } from "lucide-react";
import { Button, Dialog } from "@battlewithbytes/ui";
import type { SelectedPlatform, LoadingProgress } from "../lib/platform/types";

interface FirstTimeSetupModalProps {
  isOpen: boolean;
  platform: SelectedPlatform;
  onComplete: () => void;
  onCancel: () => void;
  onLoadCompiler: () => Promise<void>;
  onLoadHeaders: () => Promise<void>;
  compilerReady: boolean;
  headersReady: boolean;
  compilerProgress?: LoadingProgress;
  headersProgress?: LoadingProgress;
}

export function FirstTimeSetupModal({
  isOpen,
  platform,
  onComplete,
  onCancel,
  onLoadCompiler,
  onLoadHeaders,
  compilerReady,
  headersReady,
  compilerProgress,
  headersProgress,
}: FirstTimeSetupModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check if everything is ready
  useEffect(() => {
    if (compilerReady && headersReady && isLoading) {
      setIsLoading(false);
      // Small delay before closing to show completion state
      setTimeout(() => {
        onComplete();
      }, 500);
    }
  }, [compilerReady, headersReady, isLoading, onComplete]);

  const handleStartSetup = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Load compiler first (if not already loaded)
      if (!compilerReady) {
        await onLoadCompiler();
      }
      // Then load headers (if not already loaded)
      if (!headersReady) {
        await onLoadHeaders();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Setup failed");
      setIsLoading(false);
    }
  }, [compilerReady, headersReady, onLoadCompiler, onLoadHeaders]);

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "ready":
        return <Check aria-hidden="true" className="size-3.5" />;
      case "downloading":
        return <ArrowDown aria-hidden="true" className="size-3.5" />;
      case "error":
        return <X aria-hidden="true" className="size-3.5" />;
      default:
        return <Circle aria-hidden="true" className="size-3.5" />;
    }
  };

  const getItemClass = (status: string) => {
    switch (status) {
      case "ready":
        return "border-accent/40 bg-accent/5";
      case "downloading":
        return "border-info/40 bg-info/5";
      case "error":
        return "border-danger/40 bg-danger/5";
      default:
        return "border-line bg-ground";
    }
  };

  const getIconClass = (status: string) => {
    switch (status) {
      case "ready":
        return "bg-accent/20 text-accent";
      case "downloading":
        return "bg-info/20 text-info";
      case "error":
        return "bg-danger/20 text-danger";
      default:
        return "bg-surface-3 text-ink-muted";
    }
  };

  const renderProgress = (p: LoadingProgress) => (
    <div className="mt-2 h-[3px] overflow-hidden rounded-full bg-surface-3">
      <div
        className="h-full bg-info transition-[width] duration-300"
        style={{ width: `${(p.current / p.total) * 100}%` }}
      />
    </div>
  );

  const renderItem = (
    status: string,
    name: string,
    desc: string,
    size: string,
    progress?: LoadingProgress,
  ) => (
    <div
      className={`flex items-start gap-3.5 rounded-panel border px-4 py-3.5 ${getItemClass(status)}`}
    >
      <div
        className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ${getIconClass(status)}`}
      >
        {getStatusIcon(status)}
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-1 text-sm font-semibold text-ink">{name}</div>
        <div className="text-xs leading-snug text-ink-faint">{desc}</div>
        {status === "downloading" && progress && progress.total > 0
          ? renderProgress(progress)
          : null}
      </div>
      <div className="whitespace-nowrap text-xs text-ink-faint">{size}</div>
    </div>
  );

  const compilerStatus = compilerReady
    ? "ready"
    : compilerProgress?.stage === "downloading"
      ? "downloading"
      : "pending";
  const headersStatus = headersReady
    ? "ready"
    : headersProgress?.stage === "downloading"
      ? "downloading"
      : "pending";

  return (
    <Dialog
      open={isOpen}
      onClose={onCancel}
      dismissible={false}
      size="md"
      title="First time setup"
      description={`Download required toolchain components for ${platform.device.name}`}
      footer={
        <>
          <div className="mb-1 w-full text-center text-xs text-ink-faint">
            Total download: ~52 MB + {formatBytes(platform.family.headers.size)}
          </div>
          <Button onClick={onCancel} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleStartSetup}
            disabled={isLoading || (compilerReady && headersReady)}
          >
            {isLoading
              ? "Downloading..."
              : compilerReady && headersReady
                ? "Ready!"
                : "Download & setup"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {renderItem(
          compilerStatus,
          "ARM Clang compiler",
          compilerStatus === "downloading" && compilerProgress?.message
            ? compilerProgress.message
            : "WebAssembly-based ARM compiler",
          "~19 MB",
          compilerProgress,
        )}
        {renderItem(
          compilerStatus,
          "LLD linker",
          "Links object files into firmware binaries",
          "~33 MB",
        )}
        {renderItem(
          headersStatus,
          `${platform.family.name} headers`,
          headersStatus === "downloading" && headersProgress?.message
            ? headersProgress.message
            : `CMSIS and device headers for ${platform.device.name}`,
          formatBytes(platform.family.headers.size),
          headersProgress,
        )}

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-control border border-danger/50 bg-danger/10 px-3 py-2 text-sm text-danger"
          >
            <AlertTriangle aria-hidden="true" className="size-4 shrink-0" />
            {error}
          </div>
        )}
      </div>
    </Dialog>
  );
}

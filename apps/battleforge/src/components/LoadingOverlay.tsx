"use client";

import { useState } from "react";
import { Check, X, Loader2, Circle } from "lucide-react";
import { Button, Dialog } from "@battlewithbytes/ui";
import type { LoadingProgress, ToolchainState } from "../lib/platform/types";

interface LoadingOverlayProps {
  isVisible: boolean;
  toolchainState: ToolchainState;
  onDismiss?: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

function ProgressBar({ progress }: { progress: LoadingProgress }) {
  const percent =
    progress.total > 0
      ? Math.round((progress.current / progress.total) * 100)
      : 0;

  const fill =
    progress.stage === "ready"
      ? "bg-accent"
      : progress.stage === "error"
        ? "bg-danger"
        : "bg-info";

  return (
    <div className="mb-3">
      <div className="mb-1 flex justify-between text-xs text-ink-muted">
        <span>{progress.message}</span>
        {progress.total > 0 && (
          <span className="font-mono">
            {formatBytes(progress.current)} / {formatBytes(progress.total)}
          </span>
        )}
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-line">
        <div
          className={`h-full rounded-full ${fill}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

function StatusIcon({ stage }: { stage: LoadingProgress["stage"] }) {
  const cls = "size-5 shrink-0";
  switch (stage) {
    case "ready":
      return <Check aria-hidden="true" className={`${cls} text-accent`} />;
    case "error":
      return <X aria-hidden="true" className={`${cls} text-danger`} />;
    case "downloading":
    case "extracting":
      return (
        <Loader2
          aria-hidden="true"
          className={`${cls} animate-spin text-info`}
        />
      );
    default:
      return <Circle aria-hidden="true" className={`${cls} text-ink-faint`} />;
  }
}

function StatusRow({
  stage,
  name,
  detail,
}: {
  stage: LoadingProgress["stage"];
  name: string;
  detail: string;
}) {
  const border =
    stage === "ready"
      ? "border-accent"
      : stage === "error"
        ? "border-danger"
        : stage === "downloading" || stage === "extracting"
          ? "border-info"
          : "border-line";
  return (
    <div
      className={`flex items-center gap-3 rounded-panel border bg-surface-2 px-4 py-3 ${border}`}
    >
      <StatusIcon stage={stage} />
      <div className="flex flex-1 flex-col items-start">
        <span className="font-mono text-sm font-medium text-ink">{name}</span>
        <span className="text-xs text-ink-muted">{detail}</span>
      </div>
    </div>
  );
}

export function LoadingOverlay({
  isVisible,
  toolchainState,
  onDismiss,
}: LoadingOverlayProps) {
  const [showDetails, setShowDetails] = useState(false);

  // Auto-dismiss when all components are ready
  const allReady =
    toolchainState.clang.stage === "ready" &&
    toolchainState.lld.stage === "ready";

  // Check if any component is loading
  const isLoading =
    toolchainState.clang.stage === "downloading" ||
    toolchainState.clang.stage === "extracting" ||
    toolchainState.lld.stage === "downloading" ||
    toolchainState.lld.stage === "extracting" ||
    toolchainState.headers.stage === "downloading" ||
    toolchainState.headers.stage === "extracting";

  return (
    <Dialog
      open={isVisible}
      onClose={() => onDismiss?.()}
      dismissible={false}
      title="Loading BattleForge toolchain"
      description="Initializing WASM-based ARM compiler and linker"
      footer={
        <>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setShowDetails(!showDetails)}
            className="mr-auto"
          >
            {showDetails ? "Hide details" : "Show details"}
          </Button>
          {allReady && onDismiss && (
            <Button variant="primary" onClick={onDismiss}>
              Start coding
            </Button>
          )}
          {!allReady && (
            <span className="flex items-center gap-2 font-mono text-xs text-ink-muted">
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              Loading...
            </span>
          )}
        </>
      }
    >
      <div className="mb-6 flex flex-col gap-3">
        <StatusRow
          stage={toolchainState.clang.stage}
          name="Clang compiler"
          detail={
            toolchainState.clang.stage === "ready"
              ? "~42 MB loaded"
              : toolchainState.clang.message
          }
        />
        <StatusRow
          stage={toolchainState.lld.stage}
          name="LLD linker"
          detail={
            toolchainState.lld.stage === "ready"
              ? "~33 MB loaded"
              : toolchainState.lld.message
          }
        />
        {toolchainState.headers.stage !== "idle" && (
          <StatusRow
            stage={toolchainState.headers.stage}
            name="Platform headers"
            detail={toolchainState.headers.message}
          />
        )}
        {toolchainState.libs.stage !== "idle" && (
          <StatusRow
            stage={toolchainState.libs.stage}
            name="Libraries"
            detail={toolchainState.libs.message}
          />
        )}
      </div>

      {isLoading && (
        <div className="mb-2">
          {toolchainState.clang.stage === "downloading" && (
            <ProgressBar progress={toolchainState.clang} />
          )}
          {toolchainState.lld.stage === "downloading" && (
            <ProgressBar progress={toolchainState.lld} />
          )}
          {toolchainState.headers.stage === "downloading" && (
            <ProgressBar progress={toolchainState.headers} />
          )}
        </div>
      )}

      {showDetails && (
        <div className="rounded-panel bg-surface-2 p-4 text-left">
          <p className="mb-3 text-sm text-ink-muted">
            BattleForge uses WebAssembly versions of LLVM Clang and LLD to
            compile and link ARM firmware directly in your browser.
          </p>
          <ul className="list-disc pl-5 text-xs text-ink-muted">
            <li className="mb-1">
              No server required - all processing happens locally
            </li>
            <li className="mb-1">
              Supports Cortex-M0, M3, M4, and M7 architectures
            </li>
            <li className="mb-1">Outputs standard ELF files for flashing</li>
            <li className="mb-1">
              Files are cached for faster subsequent loads
            </li>
          </ul>
        </div>
      )}
    </Dialog>
  );
}

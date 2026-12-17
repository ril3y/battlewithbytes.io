"use client";

import { Hammer, Save, Zap } from "lucide-react";
import { Button } from "@battlewithbytes/ui";

interface ToolbarPanelProps {
  onLoadCompiler: () => void;
  onCompile: () => void;
  onClean?: () => void;
  onFlash: () => void;
  onSave?: () => void;
  onCloseProject?: () => void;
  onEditProject?: () => void;
  onOpenWasmTools?: () => void;
  isLoading?: boolean;
  compilerReady?: boolean;
  canSave?: boolean;
  hasBuildArtifacts?: boolean;
}

export function ToolbarPanel({
  onLoadCompiler,
  onCompile,
  onClean,
  onFlash,
  onSave,
  onCloseProject,
  onEditProject,
  onOpenWasmTools,
  isLoading,
  compilerReady,
  canSave,
  hasBuildArtifacts,
}: ToolbarPanelProps) {
  // Show simplified loading view when compiler is loading
  if (isLoading) {
    return (
      <div className="flex h-11 items-center gap-2 border-b border-line bg-surface px-3 font-mono text-xs text-ink-muted">
        <span className="loading-spinner-small" />
        Loading compiler…
      </div>
    );
  }

  return (
    <div className="flex min-h-11 flex-wrap items-center gap-x-2 gap-y-1 border-b border-line bg-surface px-3 py-1.5">
      {!compilerReady && (
        <Button size="sm" variant="outline" onClick={onLoadCompiler}>
          Load compiler
        </Button>
      )}
      <Button
        size="sm"
        variant="primary"
        icon={<Hammer aria-hidden="true" />}
        onClick={onCompile}
        disabled={!compilerReady}
      >
        Compile
      </Button>
      <Button
        size="sm"
        icon={<Zap aria-hidden="true" />}
        onClick={onFlash}
        disabled={!compilerReady}
      >
        Flash
      </Button>
      <Button
        size="sm"
        icon={<Save aria-hidden="true" />}
        onClick={onSave}
        disabled={!canSave}
      >
        Save
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={onClean}
        disabled={!hasBuildArtifacts}
      >
        Clean
      </Button>
      <div className="flex-1" />
      <Button size="sm" variant="ghost" onClick={onOpenWasmTools}>
        WASM tools
      </Button>
      <Button size="sm" variant="ghost" onClick={onEditProject}>
        Edit project
      </Button>
      <Button size="sm" variant="ghost" onClick={onCloseProject}>
        Close project
      </Button>
    </div>
  );
}

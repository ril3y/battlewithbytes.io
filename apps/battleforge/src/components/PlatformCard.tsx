"use client";

import { Plus } from "lucide-react";
import { Button } from "@battlewithbytes/ui";
import type { SelectedPlatform } from "../lib/platform/types";

interface ProjectPlatform {
  platformId: string;
  familyId: string;
  deviceId: string;
  architecture?: string;
}

interface PlatformCardProps {
  selectedPlatform: SelectedPlatform | null;
  projectPlatform?: ProjectPlatform | null;
  onClick: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const CHIP = "rounded-control bg-surface-2 px-2 py-0.5 text-ink-muted";

export function PlatformCard({
  selectedPlatform,
  projectPlatform,
  onClick,
}: PlatformCardProps) {
  return (
    <div
      className="cursor-pointer rounded-panel border border-line bg-ground p-3 transition-colors hover:border-accent"
      onClick={onClick}
    >
      <div className="mb-2.5 flex items-center justify-between">
        <span className="text-xs text-ink-muted">Target platform</span>
        <Button size="xs" variant="outline">
          Change
        </Button>
      </div>
      {selectedPlatform ? (
        <div>
          <div className="mb-2 text-[0.95rem] font-semibold text-ink">
            {selectedPlatform.device.name}
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className={CHIP}>{selectedPlatform.family.architecture}</span>
            <span className={CHIP}>
              {formatBytes(selectedPlatform.device.flash)} Flash
            </span>
            <span className={CHIP}>
              {formatBytes(selectedPlatform.device.ram)} RAM
            </span>
          </div>
        </div>
      ) : projectPlatform ? (
        <div>
          <div className="mb-2 text-[0.95rem] font-semibold text-ink">
            {projectPlatform.deviceId.toUpperCase()}
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className={CHIP}>{projectPlatform.architecture}</span>
            <span className="rounded-control bg-surface-2 px-2 py-0.5 italic text-accent">
              Click to configure platform
            </span>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 p-4 text-ink-faint">
          <span className="flex size-9 items-center justify-center rounded-full border-2 border-dashed border-line-strong">
            <Plus aria-hidden="true" className="size-5" />
          </span>
          <span className="text-center text-xs">
            Select a target platform to begin
          </span>
        </div>
      )}
    </div>
  );
}

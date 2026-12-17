"use client";

import { useState, useEffect } from "react";
import { Check, Package, Wrench, Zap, type LucideIcon } from "lucide-react";
import type { BoardManifest } from "../../lib/registry/types";
import type { FrameworkOption } from "./types";
import { GitHubRegistryFetcher } from "../../lib/registry/GitHubRegistryFetcher";

interface FrameworkSelectorProps {
  board: BoardManifest;
  selectedFramework: string | null;
  onSelect: (frameworkId: string) => void;
}

interface FrameworkConfig {
  name: string;
  description: string;
  supported: boolean;
  comingSoon?: boolean;
  note?: string;
}

interface FrameworksData {
  frameworks: Record<string, FrameworkConfig>;
}

// Cache for frameworks data
let frameworksCache: FrameworksData | null = null;

export function FrameworkSelector({
  board,
  selectedFramework,
  onSelect,
}: FrameworkSelectorProps) {
  const [frameworksData, setFrameworksData] = useState<FrameworksData | null>(
    frameworksCache,
  );
  const [loading, setLoading] = useState(!frameworksCache);

  // Load frameworks.json from submodule
  useEffect(() => {
    if (frameworksCache) {
      setFrameworksData(frameworksCache);
      return;
    }

    const loadFrameworks = async () => {
      try {
        const fetcher = new GitHubRegistryFetcher();
        const data = await fetcher.fetchJson<FrameworksData>("frameworks.json");
        frameworksCache = data;
        setFrameworksData(data);
      } catch (err) {
        console.warn("Failed to load frameworks.json:", err);
      } finally {
        setLoading(false);
      }
    };

    loadFrameworks();
  }, []);

  // Extract available frameworks from board manifest
  const boardFrameworks = board.frameworks || {};
  const boardFrameworkIds = Object.keys(boardFrameworks);

  // Build framework options from board data + frameworks.json metadata
  const frameworkOptions: FrameworkOption[] = boardFrameworkIds
    .filter((id) => {
      const globalConfig = frameworksData?.frameworks?.[id];
      // Skip if explicitly not supported in frameworks.json
      return !(globalConfig && !globalConfig.supported);
    })
    .map((id) => {
      const globalConfig = frameworksData?.frameworks?.[id];
      return {
        id,
        name: globalConfig?.name || id.charAt(0).toUpperCase() + id.slice(1),
        description: globalConfig?.description || `${id} framework`,
      };
    });

  if (loading) {
    return (
      <div className="px-5 py-10 text-center text-ink-muted">
        <p>Loading frameworks...</p>
      </div>
    );
  }

  if (frameworkOptions.length === 0) {
    return (
      <div className="px-5 py-10 text-center text-ink-muted">
        <p className="mb-2">No frameworks available for this board.</p>
        <p className="text-sm">Using native/bare-metal by default.</p>
      </div>
    );
  }

  return (
    <div className="py-2">
      <div className="mb-5">
        <h3 className="mb-2 font-mono text-lg font-semibold text-ink">
          Select framework
        </h3>
        <p className="text-sm text-ink-muted">
          Choose how you want to develop for {board.name}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {frameworkOptions.map((fw) => {
          const Icon = FRAMEWORK_ICONS[fw.id] ?? Package;
          const selected = selectedFramework === fw.id;
          return (
            <button
              key={fw.id}
              type="button"
              data-ui="button"
              aria-pressed={selected}
              className={`flex cursor-pointer items-center gap-4 rounded-panel border px-5 py-4 text-left transition-colors ${
                selected
                  ? "border-accent bg-accent/10"
                  : "border-line-strong bg-surface-2 hover:border-ink-faint hover:bg-surface-3"
              }`}
              onClick={() => onSelect(fw.id)}
            >
              <Icon
                aria-hidden="true"
                className="size-8 shrink-0 text-ink-muted"
              />
              <div className="flex flex-1 flex-col gap-1">
                <span className="font-mono text-base font-semibold text-ink">
                  {fw.name}
                </span>
                <span className="text-sm text-ink-muted">{fw.description}</span>
              </div>
              {selected && (
                <Check
                  aria-hidden="true"
                  className="size-5 shrink-0 text-accent"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const FRAMEWORK_ICONS: Record<string, LucideIcon> = {
  arduino: Wrench,
  native: Zap,
};

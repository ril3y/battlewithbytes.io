"use client";

import type { PlatformOption } from "./types";

interface PlatformSelectorProps {
  platforms: PlatformOption[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function PlatformSelector({
  platforms,
  selectedId,
  onSelect,
}: PlatformSelectorProps) {
  return (
    <div className="py-5">
      <h3 className="mb-2 text-xl font-semibold text-ink">
        Select your platform
      </h3>
      <p className="mb-6 text-sm text-ink-muted">
        Choose the microcontroller platform for your project
      </p>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-4">
        {platforms.map((platform) => {
          const selected = selectedId === platform.id;
          return (
            <button
              key={platform.id}
              type="button"
              data-ui="button"
              aria-pressed={selected}
              className={`relative flex min-h-[180px] flex-col items-center gap-3 rounded-panel border-2 px-4 py-6 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                selected
                  ? "border-accent bg-accent/10"
                  : "border-line bg-surface enabled:hover:border-accent"
              } ${platform.supported ? "cursor-pointer" : ""}`}
              onClick={() => platform.supported && onSelect(platform.id)}
              disabled={!platform.supported}
            >
              <div
                className="flex size-16 items-center justify-center rounded-panel"
                style={{ backgroundColor: `${platform.color}20` }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- static export + images.unoptimized, and `platform.icon` is a registry-supplied URL that may be remote; the onError fallback below also depends on plain <img> semantics */}
                <img
                  src={platform.icon}
                  alt={platform.name}
                  width={48}
                  height={48}
                  style={{ objectFit: "contain" }}
                  onError={(e) => {
                    // Fallback to text if image fails
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
              </div>
              <div className="font-mono text-base font-semibold text-ink">
                {platform.name}
              </div>
              <div className="flex-1 text-xs leading-snug text-ink-faint">
                {platform.description}
              </div>
              {platform.boardCount !== undefined && platform.boardCount > 0 && (
                <div className="rounded-control bg-accent/10 px-2 py-1 text-[0.7rem] text-accent">
                  {platform.boardCount} board
                  {platform.boardCount !== 1 ? "s" : ""} available
                </div>
              )}
              {platform.comingSoon && (
                <span className="absolute right-2 top-2 rounded-control border border-warn/40 bg-warn/15 px-2 py-0.5 text-[0.65rem] font-semibold text-warn">
                  Coming soon
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

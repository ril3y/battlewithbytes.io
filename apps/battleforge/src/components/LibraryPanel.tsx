"use client";

import { useState, useCallback, useEffect } from "react";
import { Search } from "lucide-react";
import { Badge, Button, Input, buttonClasses } from "@battlewithbytes/ui";
import { useLibraryManager } from "../lib/hooks/useLibraryManager";
import {
  searchPlatformIO,
  type PlatformIOLibrary,
} from "../lib/library/adapters/PlatformIOAdapter";
import type {
  LibraryRegistryEntry,
  PlatformId,
  FrameworkId,
  Architecture,
} from "../lib/library";

type LibrarySource = "curated" | "platformio";

interface LibraryPanelProps {
  platformId?: PlatformId;
  frameworkId?: FrameworkId;
  architecture?: Architecture;
  onLog?: (
    message: string,
    type?: "info" | "success" | "error" | "warning",
  ) => void;
  onLibraryFilesChanged?: (files: Map<string, Uint8Array>) => void;
  onLibraryUninstalled?: (name: string) => void;
}

export function LibraryPanel({
  platformId,
  frameworkId,
  architecture,
  onLog,
  onLibraryFilesChanged,
  onLibraryUninstalled,
}: LibraryPanelProps) {
  const {
    registryLibraries,
    getAllLibraryFiles,
    installedLibraries,
    isLoadingRegistry,
    isInstalling,
    error,
    progress,
    loadRegistryLibraries,
    searchRegistryLibraries,
    installFromRegistry,
    uninstallLibrary,
  } = useLibraryManager();

  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"browse" | "installed">("browse");
  const [librarySource, setLibrarySource] = useState<LibrarySource>("curated");
  const [platformIOLibraries, setPlatformIOLibraries] = useState<
    PlatformIOLibrary[]
  >([]);
  const [isSearchingPlatformIO, setIsSearchingPlatformIO] = useState(false);

  // Load registry libraries on mount and when platform/framework changes
  useEffect(() => {
    loadRegistryLibraries(platformId, frameworkId);
  }, [platformId, frameworkId, loadRegistryLibraries]);

  const handleSearch = useCallback(async () => {
    if (librarySource === "curated") {
      if (!searchQuery.trim()) {
        loadRegistryLibraries(platformId, frameworkId);
      } else {
        await searchRegistryLibraries(searchQuery);
      }
    } else {
      // PlatformIO search
      if (!searchQuery.trim()) {
        setPlatformIOLibraries([]);
        return;
      }
      setIsSearchingPlatformIO(true);
      try {
        const results = await searchPlatformIO({
          query: searchQuery,
          platformId,
          frameworkId,
          limit: 25,
          sortBy: "relevance",
        });
        setPlatformIOLibraries(results);
      } catch (err) {
        console.error("[LibraryPanel] PlatformIO search error:", err);
        setPlatformIOLibraries([]);
      } finally {
        setIsSearchingPlatformIO(false);
      }
    }
  }, [
    searchQuery,
    platformId,
    frameworkId,
    librarySource,
    loadRegistryLibraries,
    searchRegistryLibraries,
  ]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        handleSearch();
      }
    },
    [handleSearch],
  );

  const handleInstall = useCallback(
    async (lib: LibraryRegistryEntry) => {
      if (!architecture) {
        onLog?.("Please select a platform first", "warning");
        return;
      }

      onLog?.(`Installing ${lib.name}...`, "info");
      const result = await installFromRegistry(lib.id, architecture);
      if (result) {
        onLog?.(`${lib.name}@${lib.version} installed successfully`, "success");
        // Notify parent to add library files to VFS
        if (onLibraryFilesChanged) {
          const allFiles = await getAllLibraryFiles();
          onLibraryFilesChanged(allFiles);
        }
      } else {
        onLog?.(`Failed to install ${lib.name}`, "error");
      }
    },
    [
      installFromRegistry,
      architecture,
      onLog,
      onLibraryFilesChanged,
      getAllLibraryFiles,
    ],
  );

  const handleUninstall = useCallback(
    async (name: string) => {
      onLog?.(`Uninstalling ${name}...`, "info");
      await uninstallLibrary(name);
      // Notify parent to remove library files from VFS
      onLibraryUninstalled?.(name);
      onLog?.(`${name} uninstalled`, "success");
    },
    [uninstallLibrary, onLog, onLibraryUninstalled],
  );

  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Check if a library is installed
  const isLibraryInstalled = useCallback(
    (libId: string) => {
      return installedLibraries.some(
        (i) =>
          i.name.toLowerCase() === libId.toLowerCase() ||
          i.name.toLowerCase() === libId.replace(/-/g, "").toLowerCase(),
      );
    },
    [installedLibraries],
  );

  const tabClass = (active: boolean) =>
    `cursor-pointer border-0 border-b-2 bg-transparent px-4 py-2 font-mono text-xs transition-colors ${
      active
        ? "border-accent text-accent"
        : "border-transparent text-ink-muted hover:text-ink"
    }`;
  const emptyClass = "p-5 text-center text-ink-muted";

  return (
    <div className="library-panel flex h-full flex-col bg-surface text-[13px] text-ink">
      {/* Tabs */}
      <div className="flex border-b border-line px-2">
        <button
          type="button"
          data-ui="button"
          aria-pressed={activeTab === "browse"}
          onClick={() => setActiveTab("browse")}
          className={tabClass(activeTab === "browse")}
        >
          Browse libraries
        </button>
        <button
          type="button"
          data-ui="button"
          aria-pressed={activeTab === "installed"}
          onClick={() => setActiveTab("installed")}
          className={tabClass(activeTab === "installed")}
        >
          Installed ({installedLibraries.length})
        </button>
      </div>

      {/* Browse Tab */}
      {activeTab === "browse" && (
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Source Toggle */}
          <div className="flex gap-1 border-b border-line p-2">
            <Button
              size="sm"
              className="flex-1"
              aria-pressed={librarySource === "curated"}
              onClick={() => setLibrarySource("curated")}
            >
              BattleForge curated
            </Button>
            <Button
              size="sm"
              className="flex-1"
              aria-pressed={librarySource === "platformio"}
              onClick={() => setLibrarySource("platformio")}
            >
              PlatformIO community
            </Button>
          </div>

          {/* Search Input */}
          <div className="flex gap-2 p-2">
            <Input
              type="text"
              controlSize="sm"
              aria-label="Search libraries"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                librarySource === "curated"
                  ? "Search curated libraries..."
                  : "Search PlatformIO (14k+ libraries)..."
              }
              className="flex-1"
            />
            <Button
              variant="primary"
              size="sm"
              icon={<Search aria-hidden="true" />}
              onClick={handleSearch}
              disabled={isLoadingRegistry || isSearchingPlatformIO}
            >
              {isLoadingRegistry || isSearchingPlatformIO
                ? "Loading..."
                : "Search"}
            </Button>
          </div>

          {/* Platform/Framework Info */}
          {(platformId || frameworkId) && (
            <div className="border-b border-line px-2 py-1 text-[11px] text-ink-muted">
              Showing libraries compatible with{" "}
              {platformId && <strong>{platformId}</strong>}
              {platformId && frameworkId && " + "}
              {frameworkId && (
                <strong className="text-accent">{frameworkId}</strong>
              )}
              {architecture && <> ({architecture})</>}
            </div>
          )}

          {/* Progress / Error */}
          {progress && (
            <div className="px-2 py-1 text-xs text-ink-muted">{progress}</div>
          )}
          {error && (
            <div className="px-2 py-1 text-xs text-danger">{error}</div>
          )}

          {/* Results */}
          <div className="flex-1 overflow-auto p-2">
            {/* Curated Libraries */}
            {librarySource === "curated" && (
              <>
                {registryLibraries.length === 0 && !isLoadingRegistry && (
                  <div className={emptyClass}>
                    {searchQuery
                      ? "No libraries found"
                      : "No libraries available"}
                  </div>
                )}
                {registryLibraries.map((lib) => (
                  <RegistryLibraryCard
                    key={lib.id}
                    library={lib}
                    isInstalled={isLibraryInstalled(lib.id)}
                    onInstall={() => handleInstall(lib)}
                    isInstalling={isInstalling}
                    hasArchitecture={!!architecture}
                  />
                ))}
              </>
            )}

            {/* PlatformIO Libraries */}
            {librarySource === "platformio" && (
              <>
                {platformIOLibraries.length === 0 && !isSearchingPlatformIO && (
                  <div className={emptyClass}>
                    {searchQuery
                      ? "No libraries found. Try different keywords."
                      : "Enter a search term to find libraries on PlatformIO."}
                  </div>
                )}
                {platformIOLibraries.map((lib) => (
                  <PlatformIOLibraryCard key={lib.id} library={lib} />
                ))}
              </>
            )}
          </div>
        </div>
      )}

      {/* Installed Tab */}
      {activeTab === "installed" && (
        <div className="flex-1 overflow-auto p-2">
          {installedLibraries.length === 0 && (
            <div className={emptyClass}>No libraries installed yet</div>
          )}
          {installedLibraries.map((lib) => (
            <div
              key={`${lib.name}@${lib.version}`}
              className="mb-2 rounded-control border border-line bg-surface-2 p-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-bold">{lib.name}</div>
                  <div className="text-xs text-ink-muted">
                    v{lib.version} - {formatSize(lib.size)}
                  </div>
                </div>
                <Button
                  variant="danger"
                  size="xs"
                  onClick={() => handleUninstall(lib.name)}
                >
                  Remove
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TagRow({
  items,
  tone,
  className,
}: {
  items: string[];
  tone?: "neutral" | "info" | "accent";
  className: string;
}) {
  return (
    <div className={`flex flex-wrap gap-1 ${className}`}>
      {items.map((item) => (
        <Badge key={item} tone={tone}>
          {item}
        </Badge>
      ))}
    </div>
  );
}

// Library card for our curated registry
function RegistryLibraryCard({
  library,
  isInstalled,
  onInstall,
  isInstalling,
  hasArchitecture,
}: {
  library: LibraryRegistryEntry;
  isInstalled: boolean;
  onInstall: () => void;
  isInstalling: boolean;
  hasArchitecture: boolean;
}) {
  return (
    <div className="mb-2 rounded-control border border-line bg-surface-2 p-3">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="font-bold">{library.name}</div>
          <div className="my-1 text-xs text-ink-muted">v{library.version}</div>
          <div className="mt-1 text-xs leading-snug">{library.description}</div>
          {library.tags && library.tags.length > 0 && (
            <TagRow items={library.tags.slice(0, 4)} className="mt-2" />
          )}
          <TagRow items={library.platforms} tone="info" className="mt-1.5" />
          {library.frameworks && library.frameworks.length > 0 && (
            <TagRow items={library.frameworks} tone="accent" className="mt-1" />
          )}
        </div>
        <Button
          variant="outline"
          size="xs"
          className="ml-3"
          onClick={onInstall}
          disabled={isInstalled || isInstalling || !hasArchitecture}
          title={!hasArchitecture ? "Select a platform first" : undefined}
        >
          {isInstalled
            ? "Installed"
            : isInstalling
              ? "Installing..."
              : "Install"}
        </Button>
      </div>
    </div>
  );
}

// Library card for PlatformIO community libraries (read-only/info display)
function PlatformIOLibraryCard({ library }: { library: PlatformIOLibrary }) {
  const formatDownloads = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  return (
    <div className="mb-2 rounded-control border border-line border-l-[3px] border-l-violet bg-surface-2 p-3">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="font-bold">{library.name}</span>
            <Badge tone="violet">PlatformIO</Badge>
          </div>
          <div className="my-1 flex gap-3 text-xs text-ink-muted">
            <span>v{library.version}</span>
            <span>by {library.author}</span>
            <span title="Monthly downloads">
              {formatDownloads(library.downloads)} downloads
            </span>
          </div>
          <div className="mt-1 text-xs leading-snug">{library.description}</div>
          {library.keywords.length > 0 && (
            <TagRow items={library.keywords.slice(0, 4)} className="mt-2" />
          )}
          {library.platforms.length > 0 && (
            <TagRow items={library.platforms} tone="info" className="mt-1.5" />
          )}
          {library.frameworks.length > 0 && (
            <TagRow items={library.frameworks} tone="accent" className="mt-1" />
          )}
        </div>
        {/* Info button linking to PlatformIO */}
        {library.homepage && (
          <a
            href={library.homepage}
            target="_blank"
            rel="noopener noreferrer"
            data-ui="button"
            className={`${buttonClasses({ size: "xs" })} ml-3 no-underline`}
          >
            View
          </a>
        )}
      </div>
    </div>
  );
}

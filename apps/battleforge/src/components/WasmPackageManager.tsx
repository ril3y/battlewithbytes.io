"use client";

import { useState, useEffect, useCallback } from "react";
import { Cpu, Link2, Search, Wrench, type LucideIcon } from "lucide-react";
import { Badge, Button, Dialog, Input } from "@battlewithbytes/ui";
import type { BadgeTone } from "@battlewithbytes/ui";
import { WasmManager } from "../lib/wasm";
import type {
  ToolInfo,
  ToolCategory,
  DownloadProgress,
} from "../lib/wasm/types";

interface WasmPackageManagerProps {
  isOpen: boolean;
  onClose: () => void;
}

const CATEGORY_LABELS: Record<ToolCategory | "all", string> = {
  all: "All tools",
  compiler: "Compilers",
  linker: "Linkers",
  disassembler: "Disassemblers",
  emulator: "Emulators",
};

const CATEGORY_ICONS: Record<ToolCategory, LucideIcon> = {
  compiler: Wrench,
  linker: Link2,
  disassembler: Search,
  emulator: Cpu,
};

export function WasmPackageManager({
  isOpen,
  onClose,
}: WasmPackageManagerProps) {
  const [tools, setTools] = useState<ToolInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<
    ToolCategory | "all"
  >("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [downloadingTools, setDownloadingTools] = useState<Set<string>>(
    new Set(),
  );
  const [downloadProgress, setDownloadProgress] = useState<
    Map<string, DownloadProgress>
  >(new Map());

  // Load tools when opened
  useEffect(() => {
    if (!isOpen) return;

    const loadTools = async () => {
      try {
        setLoading(true);
        setError(null);
        const allTools = await WasmManager.getAllToolInfos();
        setTools(allTools);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load tools");
      } finally {
        setLoading(false);
      }
    };

    loadTools();
  }, [isOpen]);

  // Filter tools by category and search
  const filteredTools = tools.filter((tool) => {
    const matchesCategory =
      selectedCategory === "all" || tool.category === selectedCategory;
    const matchesSearch =
      searchQuery === "" ||
      tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tool.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tool.id.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Calculate storage usage by category
  const storageByCategory = tools.reduce(
    (acc, tool) => {
      if (tool.installed) {
        acc[tool.category] = (acc[tool.category] || 0) + tool.installed.size;
        acc.total = (acc.total || 0) + tool.installed.size;
      }
      return acc;
    },
    {} as Record<string, number>,
  );

  const handleInstall = useCallback(async (tool: ToolInfo) => {
    setDownloadingTools((prev) => new Set(prev).add(tool.id));

    try {
      const progressHandler = (progress: DownloadProgress) => {
        setDownloadProgress((prev) => new Map(prev).set(tool.id, progress));
      };

      // Route to appropriate install method based on category
      switch (tool.category) {
        case "compiler":
          await WasmManager.ensureCompiler(
            tool.id as "clang-arm" | "clang-riscv" | "clang-xtensa",
            progressHandler,
          );
          break;
        case "disassembler":
          await WasmManager.ensureDisassembler(tool.id, progressHandler);
          break;
        case "emulator":
          await WasmManager.ensureEmulator(tool.id, progressHandler);
          break;
        case "linker":
          // Linkers are bundled with compilers, no separate install needed
          alert("Linkers are installed automatically with compilers.");
          return;
        default:
          alert(`Unknown tool category: ${tool.category}`);
          return;
      }

      // Refresh tools list
      const allTools = await WasmManager.getAllToolInfos();
      setTools(allTools);
    } catch (e) {
      console.error("Install failed:", e);
      alert(`Install failed: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setDownloadingTools((prev) => {
        const next = new Set(prev);
        next.delete(tool.id);
        return next;
      });
      setDownloadProgress((prev) => {
        const next = new Map(prev);
        next.delete(tool.id);
        return next;
      });
    }
  }, []);

  const handleUninstall = useCallback(async (tool: ToolInfo) => {
    if (tool.category === "linker") {
      alert("Linkers cannot be uninstalled separately from compilers.");
      return;
    }

    if (!confirm(`Remove ${tool.name}?`)) return;

    try {
      if (tool.category === "compiler") {
        await WasmManager.removeCompiler(
          tool.id as "clang-arm" | "clang-riscv" | "clang-xtensa",
        );
      } else {
        await WasmManager.removeTool(tool.id);
      }
      const allTools = await WasmManager.getAllToolInfos();
      setTools(allTools);
    } catch (e) {
      console.error("Uninstall failed:", e);
      alert(`Uninstall failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  }, []);

  const formatBytes = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      size="xl"
      flush
      title="WASM tools"
      description="Manage compilers, disassemblers, and emulators"
    >
      {/* Search and Categories */}
      <div className="flex flex-wrap items-center gap-4 border-b border-line px-5 py-3">
        {/* Search */}
        <Input
          controlSize="sm"
          type="text"
          aria-label="Search tools"
          placeholder="Search tools..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-[200px]"
        />

        {/* Category Tabs */}
        <div className="flex gap-1">
          {(Object.keys(CATEGORY_LABELS) as Array<ToolCategory | "all">).map(
            (cat) => (
              <Button
                key={cat}
                size="sm"
                variant="ghost"
                aria-pressed={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
              >
                {CATEGORY_LABELS[cat]}
              </Button>
            ),
          )}
        </div>
      </div>

      {/* Storage Summary */}
      {storageByCategory.total > 0 && (
        <div className="flex gap-4 border-b border-line bg-surface-2 px-5 py-3 text-xs text-ink-muted">
          <span>
            <strong>Total:</strong> {formatBytes(storageByCategory.total)}
          </span>
          {Object.entries(storageByCategory)
            .filter(([key]) => key !== "total")
            .map(([cat, size]) => (
              <span key={cat}>
                {CATEGORY_LABELS[cat as ToolCategory]}: {formatBytes(size)}
              </span>
            ))}
        </div>
      )}

      {/* Tools Grid */}
      <div className="px-5 py-4">
        {loading ? (
          <div className="p-10 text-center text-ink-muted">
            Loading tools...
          </div>
        ) : error ? (
          <div className="p-10 text-center text-danger">{error}</div>
        ) : filteredTools.length === 0 ? (
          <div className="p-10 text-center text-ink-muted">No tools found</div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-3">
            {filteredTools.map((tool) => (
              <ToolCard
                key={tool.id}
                tool={tool}
                isDownloading={downloadingTools.has(tool.id)}
                progress={downloadProgress.get(tool.id)}
                onInstall={() => handleInstall(tool)}
                onUninstall={() => handleUninstall(tool)}
              />
            ))}
          </div>
        )}
      </div>
    </Dialog>
  );
}

// Tool Card Component
interface ToolCardProps {
  tool: ToolInfo;
  isDownloading: boolean;
  progress?: DownloadProgress;
  onInstall: () => void;
  onUninstall: () => void;
}

function ToolCard({
  tool,
  isDownloading,
  progress,
  onInstall,
  onUninstall,
}: ToolCardProps) {
  const formatBytes = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  const stateTones: Record<ToolInfo["state"], BadgeTone> = {
    installed: "accent",
    update_available: "warn",
    downloading: "info",
    not_installed: "neutral",
    error: "danger",
  };

  const stateLabels: Record<ToolInfo["state"], string> = {
    installed: "Installed",
    update_available: "Update available",
    downloading: "Downloading",
    not_installed: "Not installed",
    error: "Error",
  };

  const CategoryIcon = CATEGORY_ICONS[tool.category];

  return (
    <div className="rounded-panel border border-line bg-surface-2 p-3.5">
      {/* Header */}
      <div className="mb-2 flex items-start justify-between">
        <div className="flex items-center gap-2">
          <CategoryIcon
            aria-hidden="true"
            className="size-[18px] text-ink-muted"
          />
          <div>
            <div className="font-mono text-sm font-semibold text-ink">
              {tool.name}
            </div>
            <div className="text-[11px] text-ink-muted">
              v{tool.available?.fullVersion || "unknown"}
            </div>
          </div>
        </div>
        <Badge tone={stateTones[tool.state]}>{stateLabels[tool.state]}</Badge>
      </div>

      {/* Description */}
      <p className="mb-2.5 mt-0 text-xs leading-snug text-ink-muted">
        {tool.description || `${tool.category} for embedded development`}
      </p>

      {/* Meta Info */}
      <div className="mb-2.5 flex gap-3 text-[11px] text-ink-muted">
        <span>
          Size:{" "}
          {formatBytes(
            tool.available?.sizeCompressed || tool.available?.size || 0,
          )}
        </span>
        {tool.available?.architectures &&
          tool.available.architectures.length > 0 && (
            <span>
              Archs: {tool.available.architectures.slice(0, 3).join(", ")}
            </span>
          )}
      </div>

      {/* Progress Bar */}
      {isDownloading && progress && (
        <div className="mb-2.5">
          <div className="mb-1 flex justify-between text-[10px] text-ink-muted">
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

      {/* Actions */}
      <div className="flex gap-2">
        {tool.state === "installed" || tool.state === "update_available" ? (
          <>
            {tool.state === "update_available" && (
              <Button
                size="sm"
                variant="outline"
                className="flex-1"
                onClick={onInstall}
                disabled={isDownloading}
              >
                Update
              </Button>
            )}
            <Button
              size="sm"
              variant="danger"
              className={tool.state === "installed" ? "flex-1" : undefined}
              onClick={onUninstall}
              disabled={isDownloading}
            >
              Remove
            </Button>
          </>
        ) : (
          <Button
            size="sm"
            variant="secondary"
            className="flex-1"
            onClick={onInstall}
            disabled={isDownloading || tool.state === "downloading"}
          >
            {isDownloading ? "Installing..." : "Install"}
          </Button>
        )}
      </div>
    </div>
  );
}

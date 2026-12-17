"use client";

import { useState, useCallback, useEffect } from "react";
import type { Project, ProjectTemplate } from "../../lib/project/types";
import type {
  BoardManifest,
  BoardIndexEntry,
  BoardExample,
} from "../../lib/registry/types";
import type { WizardState, PlatformOption } from "./types";
import { WIZARD_STEPS } from "./types";
import { PlatformSelector } from "./PlatformSelector";
import { BoardBrowser } from "./BoardBrowser";
import { FrameworkSelector } from "./FrameworkSelector";
import { ExamplePicker } from "./ExamplePicker";
import { ProjectDetailsForm } from "./ProjectDetailsForm";
import { GitHubRegistryFetcher } from "../../lib/registry/GitHubRegistryFetcher";
import { withBasePath } from "@battlewithbytes/utils";
import { Loader2 } from "lucide-react";
import { Button, Dialog } from "@battlewithbytes/ui";

interface BoardSelectionWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onProjectCreated: (project: Project) => void;
}

export function BoardSelectionWizard({
  isOpen,
  onClose,
  onProjectCreated,
}: BoardSelectionWizardProps) {
  const [state, setState] = useState<WizardState>({
    currentStep: "platform",
    selectedPlatformId: null,
    selectedBoard: null,
    selectedFramework: null,
    selectedExample: null,
    projectName: "",
    projectDescription: "",
  });

  const [platforms, setPlatforms] = useState<PlatformOption[]>([]);
  const [boards, setBoards] = useState<BoardIndexEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingBoards, setLoadingBoards] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load registry on mount
  useEffect(() => {
    if (isOpen) {
      loadRegistry();
    }
  }, [isOpen]);

  const loadRegistry = async () => {
    try {
      setLoading(true);
      // Load registry from GitHub
      const fetcher = new GitHubRegistryFetcher();
      const registryData = await fetcher.fetchJson<{
        version: string;
        platforms: Array<{
          id: string;
          configPath: string;
          boardsPath: string;
        }>;
      }>("registry.json");

      // Load platform.json for each platform to get display metadata
      const platformList: PlatformOption[] = await Promise.all(
        (registryData.platforms || []).map(async (p) => {
          try {
            // Load platform config from GitHub
            const config = await fetcher.fetchJson<{
              name?: string;
              description?: string;
              icon?: string;
              color?: string;
              families?: string[];
            }>(p.configPath);

            // Load boards index to get board count
            let boardCount = 0;
            try {
              const boardsData = await fetcher.fetchJson<{
                boards?: unknown[];
              }>(p.boardsPath);
              boardCount = boardsData.boards?.length || 0;
            } catch {
              // Ignore board count errors
            }

            return {
              id: p.id,
              name: config.name || p.id.toUpperCase(),
              description: config.description || "",
              icon: withBasePath(
                `/images/platforms/${config.icon || p.id}.svg`,
              ),
              color: config.color || "#333",
              supported: true,
              boardCount,
              indexPath: p.boardsPath,
            };
          } catch (err) {
            console.warn(`Failed to load platform ${p.id}:`, err);
            // Return fallback for failed platform
            return {
              id: p.id,
              name: p.id.toUpperCase(),
              description: "",
              icon: withBasePath(`/images/platforms/${p.id}.svg`),
              color: "#333",
              supported: true,
              boardCount: 0,
              indexPath: p.boardsPath,
            };
          }
        }),
      );

      setPlatforms(platformList);
      // Boards will be loaded when platform is selected
      setBoards([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  const loadPlatformBoards = async (platformId: string, indexPath?: string) => {
    try {
      setLoadingBoards(true);
      setError(null);

      // Load boards from the platform's index file
      const fetcher = new GitHubRegistryFetcher();
      const path = indexPath || `${platformId}/index.json`;
      const data = await fetcher.fetchJson<{
        platform?: string;
        boards?: BoardIndexEntry[];
      }>(path);

      // Transform boards from platform index
      const basePlatform = data.platform || platformId.split("-")[0];
      const boardList: BoardIndexEntry[] = (data.boards || []).map((b) => ({
        ...b,
        // Add platform field from index data for filtering
        platform: b.platform || basePlatform,
        // Ensure path doesn't have 'boards/' prefix
        path: b.path.replace(/^boards\//, ""),
      }));

      setBoards(boardList);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error loading boards");
      setBoards([]);
    } finally {
      setLoadingBoards(false);
    }
  };

  const handlePlatformSelect = useCallback(
    (platformId: string) => {
      setState((prev) => ({
        ...prev,
        selectedPlatformId: platformId,
        selectedBoard: null,
        selectedExample: null,
        currentStep: "board",
      }));
      // Find the platform to get its indexPath
      const platform = platforms.find((p) => p.id === platformId);
      // Load boards for selected platform using indexPath
      loadPlatformBoards(platformId, platform?.indexPath);
    },
    [platforms],
  );

  const handleBoardSelect = useCallback(async (board: BoardIndexEntry) => {
    try {
      setLoading(true);
      // Load full board manifest from GitHub
      const fetcher = new GitHubRegistryFetcher();
      const manifest = await fetcher.fetchJson<BoardManifest>(board.path);
      if (!manifest) throw new Error("Failed to load board");

      setState((prev) => ({
        ...prev,
        selectedBoard: manifest,
        selectedFramework: null,
        selectedExample: null,
        projectName: manifest.name.split(" ")[0] + " Project",
        currentStep: "framework",
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load board");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleFrameworkSelect = useCallback((frameworkId: string) => {
    setState((prev) => ({
      ...prev,
      selectedFramework: frameworkId,
      selectedExample: null,
      currentStep: "example",
    }));
  }, []);

  const handleExampleSelect = useCallback(
    (example: BoardExample | ProjectTemplate | null) => {
      setState((prev) => ({
        ...prev,
        selectedExample: example,
        projectName: example ? example.name : prev.projectName,
        currentStep: "details",
      }));
    },
    [],
  );

  const handleBack = useCallback(() => {
    setState((prev) => {
      const stepIndex = WIZARD_STEPS.findIndex(
        (s) => s.key === prev.currentStep,
      );
      if (stepIndex > 0) {
        const previousStep = WIZARD_STEPS[stepIndex - 1].key;
        // Clear boards when going back to platform selection
        if (previousStep === "platform") {
          setBoards([]);
        }
        return {
          ...prev,
          currentStep: previousStep,
        };
      }
      return prev;
    });
  }, []);

  const handleCreateProject = useCallback(() => {
    if (!state.selectedBoard || !state.projectName.trim()) return;

    const now = Date.now();
    const board = state.selectedBoard;
    const example = state.selectedExample;

    // Get files from example or create blank based on framework
    let files;
    if (example) {
      files = example.files.map((f) => ({
        path: f.path,
        content: f.content,
        editable: true,
      }));
    } else if (state.selectedFramework === "arduino") {
      // Arduino framework: .ino file with setup()/loop()
      files = [
        {
          path: "/src/main.ino",
          content: `/**
 * ${state.projectName}
 * Board: ${board.name}
 * Framework: Arduino
 */

void setup() {
  // Initialize your hardware here
}

void loop() {
  // Main loop - runs repeatedly
}
`,
          editable: true,
        },
      ];
    } else {
      // Native/bare-metal framework: .c file with main()
      files = [
        {
          path: "/src/main.c",
          content: `/**
 * ${state.projectName}
 * Board: ${board.name}
 * Framework: Native (Bare Metal)
 *
 * This is a minimal bare-metal template.
 * Add your startup code, vector table, and peripheral initialization.
 */

#include <stdint.h>

int main(void) {
    // Initialize hardware

    // Main loop
    while (1) {
        // Your code here
    }

    return 0;
}
`,
          editable: true,
        },
      ];
    }

    const project: Project = {
      metadata: {
        id: `project-${now}`,
        name: state.projectName.trim(),
        description: state.projectDescription.trim() || undefined,
        createdAt: now,
        updatedAt: now,
        templateId: example?.id,
      },
      platform: {
        platformId: board.chip.platform,
        familyId: board.chip.family,
        deviceId: board.chip.device,
        architecture: board.chip.architecture,
        frameworkId:
          (state.selectedFramework as "native" | "arduino") || "native",
      },
      files,
    };

    onProjectCreated(project);
    resetWizard();
  }, [state, onProjectCreated]);

  const resetWizard = () => {
    setState({
      currentStep: "platform",
      selectedPlatformId: null,
      selectedBoard: null,
      selectedFramework: null,
      selectedExample: null,
      projectName: "",
      projectDescription: "",
    });
    // Clear boards when resetting wizard
    setBoards([]);
  };

  const handleClose = () => {
    resetWizard();
    onClose();
  };

  const currentStepIndex = WIZARD_STEPS.findIndex(
    (s) => s.key === state.currentStep,
  );
  // Boards are already filtered by platform from loadPlatformBoards()
  // but keep filter as safeguard - compare using base platform ID
  const basePlatformId = state.selectedPlatformId?.split("-")[0];
  const filteredBoards = boards.filter(
    (b) =>
      b.platform === basePlatformId || b.platform === state.selectedPlatformId,
  );

  return (
    <Dialog
      open={isOpen}
      onClose={handleClose}
      title="Create new project"
      size="xl"
      flush
      footer={
        <>
          {currentStepIndex > 0 && (
            <Button
              variant="secondary"
              className="mr-auto"
              onClick={handleBack}
            >
              Back
            </Button>
          )}
          <Button variant="secondary" onClick={handleClose}>
            Cancel
          </Button>
          {state.currentStep === "details" && (
            <Button
              variant="primary"
              onClick={handleCreateProject}
              disabled={!state.projectName.trim()}
            >
              Create project
            </Button>
          )}
        </>
      }
    >
      <div className="flex min-h-full flex-col">
        {/* Progress Steps */}
        <ol className="flex flex-wrap items-center justify-center gap-2 border-b border-line bg-ground px-6 py-3">
          {WIZARD_STEPS.map((step, index) => {
            const done = index < currentStepIndex;
            const active = index === currentStepIndex;
            return (
              <li
                key={step.key}
                aria-current={active ? "step" : undefined}
                className={`flex items-center gap-2 rounded-control border px-3 py-1.5 font-mono ${
                  active
                    ? "border-accent bg-accent/10"
                    : done
                      ? "border-accent"
                      : "border-line opacity-60"
                }`}
              >
                <span
                  className={`flex size-6 items-center justify-center rounded-full text-xs font-semibold ${
                    active || done
                      ? "bg-accent text-on-accent"
                      : "bg-surface-3 text-ink-muted"
                  }`}
                >
                  {step.number}
                </span>
                <span
                  className={`text-xs font-medium ${
                    active
                      ? "text-accent"
                      : done
                        ? "text-ink"
                        : "text-ink-muted"
                  }`}
                >
                  {step.label}
                </span>
              </li>
            );
          })}
        </ol>

        {/* Content */}
        <div className="relative min-h-[400px] flex-1 p-6">
          {(loading || loadingBoards) && (
            <div
              role="status"
              className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-ground/70 font-mono text-sm text-ink-muted"
            >
              <Loader2
                aria-hidden="true"
                className="size-8 animate-spin text-accent"
              />
              <span>{loadingBoards ? "Loading boards..." : "Loading..."}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-4 flex items-center justify-between gap-3 rounded-control border border-danger/40 bg-danger/10 px-4 py-3 font-mono text-sm text-danger"
            >
              <span>{error}</span>
              <Button variant="danger" size="sm" onClick={loadRegistry}>
                Retry
              </Button>
            </div>
          )}

          {state.currentStep === "platform" && (
            <PlatformSelector
              platforms={platforms}
              selectedId={state.selectedPlatformId}
              onSelect={handlePlatformSelect}
            />
          )}

          {state.currentStep === "board" && (
            <BoardBrowser
              boards={filteredBoards}
              onSelect={handleBoardSelect}
            />
          )}

          {state.currentStep === "framework" && state.selectedBoard && (
            <FrameworkSelector
              board={state.selectedBoard}
              selectedFramework={state.selectedFramework}
              onSelect={handleFrameworkSelect}
            />
          )}

          {state.currentStep === "example" && state.selectedBoard && (
            <ExamplePicker
              board={state.selectedBoard}
              selectedFramework={state.selectedFramework}
              selectedExample={state.selectedExample}
              onSelect={handleExampleSelect}
            />
          )}

          {state.currentStep === "details" && state.selectedBoard && (
            <ProjectDetailsForm
              board={state.selectedBoard}
              example={state.selectedExample}
              projectName={state.projectName}
              projectDescription={state.projectDescription}
              onNameChange={(name) =>
                setState((prev) => ({ ...prev, projectName: name }))
              }
              onDescriptionChange={(desc) =>
                setState((prev) => ({ ...prev, projectDescription: desc }))
              }
            />
          )}
        </div>
      </div>
    </Dialog>
  );
}

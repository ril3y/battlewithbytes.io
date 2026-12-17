"use client";

import { useState } from "react";
import Image from "next/image";
import { Folder, Trash2 } from "lucide-react";
import { Button, Dialog, IconButton } from "@battlewithbytes/ui";
import { withBasePath } from "@battlewithbytes/utils";

interface WelcomePageProps {
  onCreateProject: () => void;
  onOpenProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  recentProjects: Array<{
    id: string;
    name: string;
    platformId: string | null;
    deviceId: string | null;
    updatedAt: number;
  }>;
}

export function WelcomePage({
  onCreateProject,
  onOpenProject,
  onDeleteProject,
  recentProjects,
}: WelcomePageProps) {
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const formatLastModified = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days} day${days === 1 ? "" : "s"} ago`;
    if (hours > 0) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
    if (minutes > 0) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
    return "Just now";
  };

  const hasRecentProjects = recentProjects.length > 0;
  const pendingDelete = recentProjects.find((p) => p.id === confirmDelete);

  const steps = [
    {
      title: "Create or open a project",
      description:
        "Start a new firmware project or continue working on an existing one",
    },
    {
      title: "Write your C code",
      description:
        "Use our Monaco-based editor with syntax highlighting and autocomplete",
    },
    {
      title: "Compile to ARM firmware",
      description:
        "Build and download ELF binaries ready to flash to your device",
    },
  ];

  return (
    <div className="flex h-full w-full justify-center overflow-y-auto bg-ground px-4 py-10 text-ink md:px-5 md:py-[60px]">
      <div className="flex w-full max-w-[900px] flex-col gap-12">
        {/* Main Welcome Section */}
        <div className="px-5 py-10 text-center">
          <div className="mb-8 flex items-center justify-center">
            <Image
              src={withBasePath("/battleforge.png")}
              alt="BattleForge Logo"
              width={160}
              height={160}
              priority
            />
          </div>
          <h2 className="mb-3 font-mono text-3xl font-bold tracking-tight text-ink md:text-4xl">
            Welcome to BattleForge
          </h2>
          <p className="mb-10 text-base text-ink-muted md:text-lg">
            Browser-based embedded firmware development
          </p>

          <div className="flex flex-col items-center justify-center gap-4 md:flex-row">
            <Button
              variant="primary"
              size="lg"
              onClick={onCreateProject}
              className="w-full md:w-auto"
            >
              Create new project
            </Button>
            {hasRecentProjects && (
              <Button
                variant="secondary"
                size="lg"
                className="w-full md:w-auto"
                onClick={() => {
                  // Open the most recent project
                  if (recentProjects[0]) {
                    onOpenProject(recentProjects[0].id);
                  }
                }}
              >
                Open project
              </Button>
            )}
          </div>
        </div>

        {/* Recent Projects Section */}
        {hasRecentProjects && (
          <div className="flex flex-col gap-5">
            <h2 className="border-b border-line pb-3 font-mono text-xl font-semibold text-ink">
              Recent projects
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-[repeat(auto-fill,minmax(280px,1fr))]">
              {recentProjects.slice(0, 6).map((project) => (
                <div
                  key={project.id}
                  className="group relative rounded-panel border border-line bg-surface transition-colors hover:border-line-strong hover:bg-surface-2"
                >
                  <button
                    type="button"
                    data-ui="button"
                    onClick={() => onOpenProject(project.id)}
                    className="flex w-full cursor-pointer items-start gap-3 rounded-panel p-4 pr-12 text-left"
                  >
                    <Folder
                      aria-hidden="true"
                      className="size-7 shrink-0 text-ink-muted"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="mb-1.5 block truncate font-mono text-base font-semibold text-ink">
                        {project.name}
                      </span>
                      <span className="flex flex-col gap-1 text-xs text-ink-faint">
                        {project.platformId && (
                          <span className="w-fit rounded-[4px] bg-surface-3 px-2 py-0.5 font-mono text-ink-muted">
                            {project.deviceId || project.platformId}
                          </span>
                        )}
                        <span>{formatLastModified(project.updatedAt)}</span>
                      </span>
                    </span>
                  </button>
                  <IconButton
                    label="Delete project"
                    size="sm"
                    onClick={() => setConfirmDelete(project.id)}
                    className="absolute right-3 top-3 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
                  >
                    <Trash2 aria-hidden="true" />
                  </IconButton>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Delete Confirmation Dialog */}
        <Dialog
          open={confirmDelete !== null}
          onClose={() => setConfirmDelete(null)}
          title="Delete project?"
          size="sm"
          footer={
            <>
              <Button
                data-autofocus
                variant="ghost"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  if (confirmDelete) onDeleteProject(confirmDelete);
                  setConfirmDelete(null);
                }}
              >
                Delete
              </Button>
            </>
          }
        >
          <p className="text-sm leading-relaxed text-ink-muted">
            Are you sure you want to delete &quot;{pendingDelete?.name}&quot;?
            This action cannot be undone.
          </p>
        </Dialog>

        {/* Quick Start Guide */}
        <div className="flex flex-col gap-5">
          <h2 className="border-b border-line pb-3 font-mono text-xl font-semibold text-ink">
            Quick start
          </h2>
          <div className="flex flex-col gap-4">
            {steps.map((step, i) => (
              <div
                key={step.title}
                className="flex flex-col items-start gap-4 rounded-panel border border-line bg-surface p-5 md:flex-row"
              >
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-accent/40 bg-accent/10 font-mono text-lg font-bold text-accent">
                  {i + 1}
                </div>
                <div className="flex flex-1 flex-col gap-1.5">
                  <div className="font-mono text-base font-semibold text-ink">
                    {step.title}
                  </div>
                  <div className="text-sm leading-normal text-ink-muted">
                    {step.description}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import type { BoardManifest, BoardExample } from "../../lib/registry/types";
import type { ProjectTemplate } from "../../lib/project/types";
import { withBasePath } from "@battlewithbytes/utils";
import { CircuitBoard, ExternalLink, FileText, LayoutGrid } from "lucide-react";
import { Field, Input, Textarea } from "@battlewithbytes/ui";

function resolveImagePath(path: string | undefined): string | undefined {
  if (!path) return undefined;
  return path.startsWith("/") ? withBasePath(path) : path;
}

interface ProjectDetailsFormProps {
  board: BoardManifest;
  example: BoardExample | ProjectTemplate | null;
  projectName: string;
  projectDescription: string;
  onNameChange: (name: string) => void;
  onDescriptionChange: (description: string) => void;
}

export function ProjectDetailsForm({
  board,
  example,
  projectName,
  projectDescription,
  onNameChange,
  onDescriptionChange,
}: ProjectDetailsFormProps) {
  return (
    <div className="py-5">
      <h3 className="mb-2 font-mono text-lg font-semibold text-ink">
        Project details
      </h3>
      <p className="mb-6 text-sm text-ink-muted">
        Review your selections and name your project
      </p>

      {/* Summary */}
      <div className="mb-6">
        <h4 className={SECTION_LABEL}>Configuration summary</h4>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3">
          {[
            ["Platform", board.chip.platform.toUpperCase()],
            ["Board", board.name],
            ["Architecture", board.chip.architecture],
            ["Template", example?.name || "Blank project"],
          ].map(([label, value]) => (
            <div
              key={label}
              className="rounded-control border border-line bg-ground px-4 py-3"
            >
              <span className="mb-1 block text-[11px] text-ink-faint">
                {label}
              </span>
              <span className="block font-mono text-sm font-medium text-ink">
                {value}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Board info card */}
      <div className="mb-6 flex flex-col gap-5 rounded-panel border border-line bg-surface-2 p-5 sm:flex-row">
        <div className="flex h-40 w-full shrink-0 items-center justify-center overflow-hidden rounded-control bg-ground sm:h-[120px] sm:w-40">
          {board.assets?.image ? (
            // eslint-disable-next-line @next/next/no-img-element -- static export + images.unoptimized, and the src is a registry-supplied path resolved at runtime, so next/image gains nothing and would need intrinsic dimensions the registry does not provide
            <img
              src={resolveImagePath(board.assets.image)}
              alt={board.name}
              className="size-full object-contain"
            />
          ) : board.assets?.thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element -- static export + images.unoptimized, and the src is a registry-supplied path resolved at runtime, so next/image gains nothing and would need intrinsic dimensions the registry does not provide
            <img
              src={resolveImagePath(board.assets.thumbnail)}
              alt={board.name}
              className="size-full object-contain"
            />
          ) : (
            <CircuitBoard
              aria-hidden="true"
              strokeWidth={1.5}
              className="size-16 text-line-strong"
            />
          )}
        </div>
        <div className="flex flex-1 flex-col gap-2">
          <div className="font-mono text-base font-semibold text-ink">
            {board.name}
          </div>
          <div className="text-sm leading-snug text-ink-muted">
            {board.description}
          </div>
          {board.features && board.features.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {board.features.slice(0, 6).map((feature) => (
                <span
                  key={feature}
                  className="rounded-control bg-accent/10 px-2.5 py-0.5 font-mono text-[11px] text-accent"
                >
                  {feature}
                </span>
              ))}
            </div>
          )}
          <div className="mt-2 flex gap-3">
            {board.documentation?.product && (
              <a
                href={board.documentation?.product}
                target="_blank"
                rel="noopener noreferrer"
                className={LINK}
              >
                <ExternalLink aria-hidden="true" className="size-3.5" />
                Product page
              </a>
            )}
            {board.documentation?.pinout && (
              <a
                href={board.documentation?.pinout}
                target="_blank"
                rel="noopener noreferrer"
                className={LINK}
              >
                <LayoutGrid aria-hidden="true" className="size-3.5" />
                Pinout
              </a>
            )}
            {board.documentation?.datasheet && (
              <a
                href={board.documentation?.datasheet}
                target="_blank"
                rel="noopener noreferrer"
                className={LINK}
              >
                <FileText aria-hidden="true" className="size-3.5" />
                Datasheet
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Form fields */}
      <div className="mb-6 flex flex-col gap-4">
        <h4 className={SECTION_LABEL}>Project information</h4>

        <Field
          label="Project name *"
          hint="Choose a descriptive name for your project"
        >
          <Input
            type="text"
            value={projectName}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder="My Project"
            maxLength={64}
          />
        </Field>

        <Field label="Description (optional)">
          <Textarea
            value={projectDescription}
            onChange={(e) => onDescriptionChange(e.target.value)}
            placeholder="A brief description of what your project does..."
            rows={3}
            maxLength={256}
            className="resize-y"
          />
        </Field>
      </div>

      {/* Example preview */}
      {example && example.files.length > 0 && (
        <div className="mt-6">
          <h4 className={SECTION_LABEL}>Template preview</h4>
          <div className="overflow-hidden rounded-control border border-line bg-ground">
            <div className="flex items-center gap-2 border-b border-line bg-surface px-4 py-2.5 font-mono text-xs text-ink-muted">
              <FileText aria-hidden="true" className="size-3.5" />
              <span>{example.files[0].path}</span>
            </div>
            <pre className="m-0 max-h-[200px] overflow-auto p-4 text-xs leading-normal text-ink-muted">
              <code className="font-mono">
                {example.files[0].content.slice(0, 500)}
              </code>
              {example.files[0].content.length > 500 && (
                <span className="italic text-ink-faint">... (truncated)</span>
              )}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

const SECTION_LABEL = "mb-3 font-mono text-xs font-semibold text-ink-muted";
const LINK = "flex items-center gap-1.5 text-xs text-info hover:underline";

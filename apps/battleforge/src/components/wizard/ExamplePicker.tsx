"use client";

import { useState, useMemo, useEffect } from "react";
import type { BoardManifest, BoardExample } from "../../lib/registry/types";
import { getTemplatesForPlatform } from "../../lib/project/TemplateLoader";
import type { ProjectTemplate } from "../../lib/project/types";
import { withBasePath } from "@battlewithbytes/utils";
import {
  CircuitBoard,
  ExternalLink,
  FilePlus,
  FileText,
  Loader2,
} from "lucide-react";
import { Button, buttonClasses } from "@battlewithbytes/ui";

function resolveImagePath(path: string | undefined): string | undefined {
  if (!path) return undefined;
  return path.startsWith("/") ? withBasePath(path) : path;
}

interface ExamplePickerProps {
  board: BoardManifest;
  selectedFramework: string | null;
  selectedExample: BoardExample | ProjectTemplate | null;
  onSelect: (example: BoardExample | ProjectTemplate | null) => void;
}

export function ExamplePicker({
  board,
  selectedFramework,
  selectedExample,
  onSelect,
}: ExamplePickerProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [frameworkTemplates, setFrameworkTemplates] = useState<
    ProjectTemplate[]
  >([]);
  const [templatesLoading, setTemplatesLoading] = useState(false);

  // Get board-specific examples
  const boardExamples = board.examples || [];

  // Load framework-compatible templates from data/boards
  useEffect(() => {
    if (!selectedFramework) {
      setFrameworkTemplates([]);
      return;
    }

    let cancelled = false;
    setTemplatesLoading(true);

    getTemplatesForPlatform(
      board.chip.platform,
      board.chip.family,
      board.chip.architecture,
    )
      .then((templates) => {
        if (cancelled) return;

        // Filter by framework and exclude blank template
        const filtered = templates.filter((template) => {
          // Skip blank template - we show our own blank option
          if (template.id === "blank") return false;

          // Match framework
          if (template.framework && template.framework !== selectedFramework) {
            return false;
          }

          // If no framework specified, show for native framework
          if (!template.framework && selectedFramework === "native") {
            return true;
          }

          return template.framework === selectedFramework;
        });

        setFrameworkTemplates(filtered);
      })
      .catch((error) => {
        console.error("Error loading templates:", error);
        if (!cancelled) setFrameworkTemplates([]);
      })
      .finally(() => {
        if (!cancelled) setTemplatesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    selectedFramework,
    board.chip.platform,
    board.chip.family,
    board.chip.architecture,
  ]);

  // Combine board examples and framework templates
  const examples = boardExamples;

  // Extract unique categories
  const categories = useMemo(() => {
    const catSet = new Set<string>();
    examples.forEach((ex) => {
      if (ex.category) catSet.add(ex.category);
    });
    return Array.from(catSet).sort();
  }, [examples]);

  // Filter by category
  const filteredExamples = useMemo(() => {
    if (!selectedCategory) return examples;
    return examples.filter((ex) => ex.category === selectedCategory);
  }, [examples, selectedCategory]);

  const difficultyClass = (difficulty?: string) => {
    switch (difficulty) {
      case "beginner":
        return "text-accent";
      case "intermediate":
        return "text-warn";
      case "advanced":
        return "text-danger";
      default:
        return "text-ink-muted";
    }
  };

  return (
    <div className="py-5">
      <h3 className="mb-2 font-mono text-lg font-semibold text-ink">
        Choose a template
      </h3>
      <p className="mb-5 text-sm text-ink-muted">
        Start with an example or create a blank project
      </p>

      {/* Board info summary */}
      <div className="mb-5 flex items-center gap-4 rounded-panel border border-line bg-ground p-4">
        <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-control bg-surface-2">
          {board.assets?.thumbnail ? (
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
              className="size-8 text-ink-faint"
            />
          )}
        </div>
        <div className="flex-1">
          <div className="font-mono text-base font-semibold text-ink">
            {board.name}
          </div>
          <div className="mt-0.5 text-xs text-ink-faint">
            {board.chip.architecture} • {board.vendor}
          </div>
        </div>
        {board.documentation?.product && (
          <a
            href={board.documentation.product}
            target="_blank"
            rel="noopener noreferrer"
            data-ui="button"
            className={buttonClasses({ variant: "secondary", size: "sm" })}
          >
            <ExternalLink aria-hidden="true" />
            Docs
          </a>
        )}
      </div>

      {/* Category filter */}
      {categories.length > 1 && (
        <div className="mb-4 flex flex-wrap gap-2">
          <Button
            size="sm"
            aria-pressed={!selectedCategory}
            onClick={() => setSelectedCategory(null)}
          >
            All
          </Button>
          {categories.map((cat) => (
            <Button
              key={cat}
              size="sm"
              aria-pressed={selectedCategory === cat}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>
      )}

      {/* Example grid */}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
        {/* Blank project option */}
        <button
          type="button"
          data-ui="button"
          aria-pressed={selectedExample === null}
          className={`${CARD} border-dashed ${selectedExample === null ? CARD_SELECTED : CARD_IDLE}`}
          onClick={() => onSelect(null)}
        >
          <FilePlus aria-hidden="true" className="size-9 text-ink-faint" />
          <div className={CARD_NAME}>Blank project</div>
          <div className={CARD_DESC}>Start with an empty main.cpp file</div>
        </button>

        {filteredExamples.map((example) => {
          const selected = selectedExample?.id === example.id;
          return (
            <button
              key={example.id}
              type="button"
              data-ui="button"
              aria-pressed={selected}
              className={`${CARD} ${selected ? CARD_SELECTED : CARD_IDLE}`}
              onClick={() => onSelect(example)}
            >
              <FileText aria-hidden="true" className="size-9 text-accent" />
              <div className="flex items-center gap-2">
                <div className={CARD_NAME}>{example.name}</div>
                {example.difficulty && (
                  <span
                    className={`font-mono text-[11px] font-semibold ${difficultyClass(example.difficulty)}`}
                  >
                    {example.difficulty}
                  </span>
                )}
              </div>
              <div className={CARD_DESC}>{example.description}</div>
              {example.libraries && example.libraries.length > 0 && (
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {example.libraries.map((lib) => (
                    <span
                      key={lib}
                      className="rounded-control bg-info/10 px-2 py-0.5 font-mono text-[11px] text-info"
                    >
                      {lib}
                    </span>
                  ))}
                </div>
              )}
              {example.features && example.features.length > 0 && (
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {example.features.map((feat) => (
                    <span
                      key={feat}
                      className="rounded-control bg-surface-3 px-2 py-0.5 font-mono text-[11px] text-ink-muted"
                    >
                      {feat}
                    </span>
                  ))}
                </div>
              )}
            </button>
          );
        })}

        {/* Framework templates from data/boards */}
        {templatesLoading && (
          <div
            role="status"
            className="flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-panel border border-dashed border-line-strong p-5"
          >
            <Loader2
              aria-hidden="true"
              className="size-6 animate-spin text-accent"
            />
            <div className={CARD_NAME}>Loading templates...</div>
          </div>
        )}
        {frameworkTemplates.map((template) => {
          const selected =
            !!selectedExample &&
            "id" in selectedExample &&
            selectedExample.id === template.id;
          return (
            <button
              key={template.id}
              type="button"
              data-ui="button"
              aria-pressed={selected}
              className={`${CARD} ${selected ? "border-info bg-info/10" : "border-info/50 bg-surface-2 hover:border-info"}`}
              onClick={() => onSelect(template)}
            >
              {template.icon ? (
                <span className="text-2xl">{template.icon}</span>
              ) : (
                <FileText aria-hidden="true" className="size-9 text-info" />
              )}
              <div className="flex items-center gap-2">
                <div className={CARD_NAME}>{template.name}</div>
                <span className="rounded-control bg-info/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-info">
                  Template
                </span>
              </div>
              <div className={CARD_DESC}>{template.description}</div>
            </button>
          );
        })}
      </div>

      {examples.length === 0 &&
        frameworkTemplates.length === 0 &&
        !templatesLoading && (
          <div className="p-8 text-center text-ink-faint">
            <p>No examples available for this board yet.</p>
            <p className="mt-2 text-sm">
              You can still create a blank project.
            </p>
          </div>
        )}
    </div>
  );
}

const CARD =
  "flex cursor-pointer flex-col gap-2 rounded-panel border p-5 text-left transition-colors";
const CARD_IDLE = "border-line-strong bg-surface-2 hover:border-accent";
const CARD_SELECTED = "border-accent bg-accent/10";
const CARD_NAME = "font-mono text-base font-semibold text-ink";
const CARD_DESC = "text-xs leading-snug text-ink-muted";

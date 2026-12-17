"use client";

/**
 * DefinitionManagerModal - Manage CAN Overlay Definitions
 *
 * Allows users to:
 * - View and select available definitions
 * - Upload custom definitions
 * - View definition metadata
 */

import React, { useState } from "react";
import { Upload } from "lucide-react";
import {
  Badge,
  Button,
  Dialog,
  Panel,
  buttonClasses,
} from "@battlewithbytes/ui";
import type { DefinitionMetadata } from "../overlays/decoder/definitionManager";

interface DefinitionManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  definitions: DefinitionMetadata[];
  activeDefinitionId?: string;
  onSelectDefinition: (id: string) => void;
  onUploadDefinition: (
    file: File,
  ) => Promise<{ success: boolean; error?: string }>;
}

export const DefinitionManagerModal: React.FC<DefinitionManagerModalProps> = ({
  isOpen,
  onClose,
  definitions,
  activeDefinitionId,
  onSelectDefinition,
  onUploadDefinition,
}) => {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadError(null);

    try {
      const result = await onUploadDefinition(file);
      if (!result.success) {
        setUploadError(result.error || "Upload failed");
      }
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(false);
      event.target.value = ""; // Reset input
    }
  };

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title="CAN overlay definitions"
      description="Select or upload a definition to decode messages"
      size="lg"
      footer={<Button onClick={onClose}>Close</Button>}
    >
      <div className="space-y-4">
        <Panel title="Upload custom definition" className="bg-surface-2">
          <label
            className={buttonClasses({ block: true })}
            aria-disabled={uploading || undefined}
          >
            <Upload aria-hidden="true" />
            {uploading ? "Uploading..." : "Choose JSON file"}
            <input
              type="file"
              data-ui="file"
              accept=".json"
              onChange={handleFileUpload}
              disabled={uploading}
              className="sr-only"
            />
          </label>
          {uploadError && (
            <div
              role="alert"
              className="mt-2 rounded-control border border-danger/40 bg-danger/10 p-2 text-xs text-danger"
            >
              {uploadError}
            </div>
          )}
          <p className="mt-2 text-xs text-ink-faint">
            Upload a custom CAN definition file (JSON format)
          </p>
        </Panel>

        <section>
          <h3 className="mb-2 font-mono text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Available definitions
          </h3>
          {definitions.length === 0 ? (
            <div className="py-8 text-center text-ink-faint">
              No definitions available
            </div>
          ) : (
            <div className="space-y-2">
              {definitions.map((def) => {
                const isActive = def.id === activeDefinitionId;
                const isBuiltin = def.source === "builtin";

                return (
                  <div
                    key={def.id}
                    className={`rounded-panel border p-4 ${
                      isActive
                        ? "border-accent/50 bg-accent/10"
                        : "border-line bg-surface-2"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="mb-1 flex items-center gap-2">
                          <h4 className="font-mono text-sm font-semibold text-ink">
                            {def.name}
                          </h4>
                          <Badge tone={isBuiltin ? "info" : "violet"}>
                            {isBuiltin ? "BUILT-IN" : "CUSTOM"}
                          </Badge>
                          {isActive && <Badge tone="accent">ACTIVE</Badge>}
                        </div>
                        {def.description && (
                          <p className="mb-2 text-xs text-ink-muted">
                            {def.description}
                          </p>
                        )}
                        {def.author && (
                          <p className="text-xs text-ink-faint">
                            Author: {def.author}
                          </p>
                        )}
                        <div className="mt-2 flex items-center gap-4 text-xs text-ink-faint">
                          <span>{def.messageCount} messages</span>
                          <span>{def.widgetCount} widgets</span>
                          <span>{def.layoutCount} layouts</span>
                        </div>
                      </div>
                      {!isActive && (
                        <Button
                          size="sm"
                          onClick={() => onSelectDefinition(def.id)}
                        >
                          Activate
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </Dialog>
  );
};

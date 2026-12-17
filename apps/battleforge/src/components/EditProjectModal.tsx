"use client";

import { useState, useEffect } from "react";
import {
  Button,
  Checkbox,
  Dialog,
  Field,
  Input,
  Textarea,
} from "@battlewithbytes/ui";
import { useProject } from "../lib/project/ProjectContext";

interface EditProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const AVAILABLE_LIBRARIES = [
  {
    id: "freertos",
    name: "FreeRTOS",
    description: "Real-time operating system kernel",
  },
];

export function EditProjectModal({ isOpen, onClose }: EditProjectModalProps) {
  const { currentProject, saveProject } = useProject();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedLibraries, setSelectedLibraries] = useState<string[]>([]);
  const [compilerFlags, setCompilerFlags] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (currentProject && isOpen) {
      setName(currentProject.metadata.name || "");
      setDescription(currentProject.metadata.description || "");
      setSelectedLibraries(currentProject.libraries || []);
      setCompilerFlags(currentProject.compilerFlags || "");
    }
  }, [currentProject, isOpen]);

  const handleSave = async () => {
    if (!currentProject) return;

    setIsSaving(true);
    try {
      await saveProject({
        metadata: {
          ...currentProject.metadata,
          name,
          description,
        },
        libraries: selectedLibraries,
        compilerFlags,
      });
      onClose();
    } catch (error) {
      console.error("Failed to save project settings:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const toggleLibrary = (libId: string) => {
    setSelectedLibraries((prev) =>
      prev.includes(libId)
        ? prev.filter((id) => id !== libId)
        : [...prev, libId],
    );
  };

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title="Edit project"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSave} disabled={isSaving}>
            {isSaving ? "Saving..." : "Save changes"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Project name">
          <Input
            id="project-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="My Project"
          />
        </Field>

        <Field label="Description">
          <Textarea
            id="project-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="A brief description of your project..."
            rows={3}
          />
        </Field>

        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-ink-muted">Libraries</span>
          <div className="flex flex-col gap-2">
            {AVAILABLE_LIBRARIES.map((lib) => (
              <Checkbox
                key={lib.id}
                checked={selectedLibraries.includes(lib.id)}
                onChange={() => toggleLibrary(lib.id)}
                label={
                  <span className="flex flex-col">
                    <span className="font-mono text-sm text-ink">
                      {lib.name}
                    </span>
                    <span className="text-xs text-ink-faint">
                      {lib.description}
                    </span>
                  </span>
                }
              />
            ))}
          </div>
        </div>

        <Field
          label="Custom compiler flags"
          hint="Additional flags passed to the compiler"
        >
          <Input
            id="compiler-flags"
            type="text"
            value={compilerFlags}
            onChange={(e) => setCompilerFlags(e.target.value)}
            placeholder="-O2 -Wall"
          />
        </Field>
      </div>
    </Dialog>
  );
}

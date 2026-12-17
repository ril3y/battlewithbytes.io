"use client";

/**
 * Project Menu Component
 *
 * Provides UI for project management: New, Save, Load, Auto-save toggle
 */

import React, { useState, useRef, useEffect } from "react";
import {
  Check,
  ChevronDown,
  FilePlus,
  Pencil,
  Save,
  Upload,
} from "lucide-react";
import {
  Button,
  Dialog,
  Field,
  Input,
  Menu,
  MenuItem,
  MenuSeparator,
  Textarea,
} from "@battlewithbytes/ui";

interface ProjectMenuProps {
  projectName: string;
  hasUnsavedChanges: boolean;
  autoSaveEnabled: boolean;
  onNew: () => void;
  onSave: () => void;
  onLoad: (file: File) => void;
  onAutoSaveToggle: (enabled: boolean) => void;
  onEditMetadata: (name: string, description: string) => void;
}

export default function ProjectMenu({
  projectName,
  hasUnsavedChanges,
  autoSaveEnabled,
  onNew,
  onSave,
  onLoad,
  onAutoSaveToggle,
  onEditMetadata,
}: ProjectMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [showNewProjectDialog, setShowNewProjectDialog] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const handleLoad = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onLoad(file);
      setIsOpen(false);

      // Clear the input so the same file can be loaded again
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleNew = () => {
    if (hasUnsavedChanges) {
      setShowNewDialog(true);
      setIsOpen(false);
    } else {
      // Show dialog to get project name/description
      setShowNewProjectDialog(true);
      setIsOpen(false);
    }
  };

  const confirmNew = () => {
    // Show dialog to get project name/description for new project
    setShowNewProjectDialog(true);
    setShowNewDialog(false);
    setIsOpen(false);
  };

  const handleSave = () => {
    // If project is still "Untitled Project", show Save As dialog
    if (
      projectName === "Untitled Project" ||
      projectName.startsWith("Untitled")
    ) {
      setShowEditDialog(true);
      setIsOpen(false);
    } else {
      onSave();
      setIsOpen(false);
    }
  };

  const isUntitled =
    projectName === "Untitled Project" || projectName.startsWith("Untitled");

  return (
    <>
      <div className="relative" ref={menuRef}>
        {/* Project Name and Menu Button */}
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsOpen(!isOpen)}
            title="Project menu"
            aria-haspopup="menu"
            aria-expanded={isOpen}
          >
            <span className="text-accent">Project:</span>
            <span className="max-w-[24ch] truncate" title={projectName}>
              {projectName}
            </span>
            {hasUnsavedChanges && (
              <span
                className="inline-block size-2 rounded-full bg-warn"
                title="Unsaved changes"
              />
            )}
            <ChevronDown
              aria-hidden="true"
              className={isOpen ? "rotate-180" : undefined}
            />
          </Button>

          {/* Auto-save indicator */}
          {autoSaveEnabled && (
            <div className="flex items-center gap-1 text-xs text-ink-muted">
              <div className="size-2 rounded-full bg-accent" />
              <span>Auto-save</span>
            </div>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".bmproj,.json"
          onChange={handleLoad}
          aria-label="Load project file"
          className="hidden"
        />

        {/* Dropdown Menu */}
        {isOpen && (
          <Menu
            focusFirst
            onClose={() => {
              setIsOpen(false);
              menuRef.current
                ?.querySelector<HTMLElement>('[aria-haspopup="menu"]')
                ?.focus();
            }}
            className="absolute right-0 top-full z-[60] mt-1 w-64"
          >
            <MenuItem
              icon={<FilePlus aria-hidden="true" />}
              onClick={handleNew}
            >
              New project
            </MenuItem>
            <MenuItem
              icon={<Save aria-hidden="true" />}
              onClick={handleSave}
              shortcut={hasUnsavedChanges ? "*" : undefined}
            >
              {isUntitled ? "Save as..." : "Save project"}
            </MenuItem>
            <MenuItem
              icon={<Upload aria-hidden="true" />}
              onClick={() => fileInputRef.current?.click()}
            >
              Load project
            </MenuItem>
            <MenuSeparator />
            <MenuItem
              icon={<Pencil aria-hidden="true" />}
              onClick={() => {
                setShowEditDialog(true);
                setIsOpen(false);
              }}
            >
              Edit project info
            </MenuItem>
            <MenuItem
              role="menuitemcheckbox"
              aria-checked={autoSaveEnabled}
              icon={
                autoSaveEnabled ? (
                  <Check aria-hidden="true" className="text-accent" />
                ) : (
                  <span aria-hidden="true" className="size-3.5" />
                )
              }
              onClick={() => onAutoSaveToggle(!autoSaveEnabled)}
            >
              Auto-save (30s)
            </MenuItem>
          </Menu>
        )}
      </div>

      {/* Edit Project Dialog (for editing existing project or Save As) */}
      {showEditDialog && (
        <EditProjectDialog
          currentName={projectName}
          title={
            projectName === "Untitled Project" ||
            projectName.startsWith("Untitled")
              ? "Save project as"
              : "Edit project info"
          }
          onSave={(name, description) => {
            // Update metadata first
            onEditMetadata(name, description);
            // If this was a Save As, also trigger save (synchronously)
            if (
              projectName === "Untitled Project" ||
              projectName.startsWith("Untitled")
            ) {
              onSave();
            }
            setShowEditDialog(false);
          }}
          onCancel={() => setShowEditDialog(false)}
        />
      )}

      {/* New Project Dialog (get name/description for new project) */}
      {showNewProjectDialog && (
        <EditProjectDialog
          currentName=""
          title="New project"
          onSave={(name, description) => {
            // Create new project first
            onNew();
            // Immediately set metadata (must be synchronous)
            onEditMetadata(name, description);
            // Close dialog
            setShowNewProjectDialog(false);
          }}
          onCancel={() => setShowNewProjectDialog(false)}
        />
      )}

      {/* New Project Confirmation Dialog (when unsaved changes exist) */}
      {showNewDialog && (
        <ConfirmDialog
          title="Unsaved changes"
          message="You have unsaved changes. Creating a new project will discard them. Continue?"
          confirmLabel="Create new"
          onConfirm={confirmNew}
          onCancel={() => setShowNewDialog(false)}
        />
      )}
    </>
  );
}

/**
 * Edit Project Metadata Dialog
 */
interface EditProjectDialogProps {
  currentName: string;
  title?: string;
  onSave: (name: string, description: string) => void;
  onCancel: () => void;
}

function EditProjectDialog({
  currentName,
  title = "Edit project info",
  onSave,
  onCancel,
}: EditProjectDialogProps) {
  const [name, setName] = useState(currentName);
  const [description, setDescription] = useState("");

  const handleSave = () => {
    if (name.trim()) {
      onSave(name.trim(), description.trim());
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey && name.trim()) {
      e.preventDefault();
      handleSave();
    }
  };

  return (
    <Dialog
      open
      onClose={onCancel}
      title={title}
      size="md"
      footer={
        <>
          <Button onClick={onCancel}>Cancel</Button>
          <Button
            variant="primary"
            onClick={handleSave}
            disabled={!name.trim()}
          >
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Project name">
          <Input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="My Debug Session"
            data-autofocus
          />
        </Field>
        <Field label="Description" aside="optional">
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add notes about this debugging session..."
            rows={3}
          />
        </Field>
      </div>
    </Dialog>
  );
}

/**
 * Confirmation Dialog
 */
interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

function ConfirmDialog({
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Dialog
      open
      onClose={onCancel}
      title={title}
      size="sm"
      footer={
        <>
          <Button data-autofocus onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-sm text-ink-muted">{message}</p>
    </Dialog>
  );
}

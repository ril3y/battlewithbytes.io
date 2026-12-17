"use client";

/**
 * Analysis Progress Modal
 *
 * Visual progress indicator for firmware analysis
 * Shows current stage and progress percentage
 */

import React from "react";
import { Loader2 } from "lucide-react";
import { Button, Dialog } from "@battlewithbytes/ui";

interface AnalysisProgressModalProps {
  isVisible: boolean;
  stage: string;
  progress: number;
  message?: string;
  title?: string;
  onDismiss?: () => void;
  onCancel?: () => void;
  showCancelButton?: boolean;
}

export default function AnalysisProgressModal({
  isVisible,
  stage,
  progress,
  message,
  title = "Processing",
  onDismiss,
  onCancel,
  showCancelButton = false,
}: AnalysisProgressModalProps) {
  if (!isVisible) return null;

  return (
    <Dialog
      open
      onClose={() => onCancel?.()}
      dismissible={false}
      title={
        <span className="flex items-center gap-3">
          <Loader2
            aria-hidden="true"
            className="size-4 animate-spin text-accent"
          />
          {title}
        </span>
      }
      size="sm"
      footer={
        showCancelButton && onCancel ? (
          <Button variant="danger" onClick={onCancel}>
            Cancel
          </Button>
        ) : undefined
      }
    >
      {/* Progress Bar */}
      <div>
        <div className="mb-2 flex justify-between text-sm text-ink-muted">
          <span>{stage}</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div
          role="progressbar"
          aria-label={title}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(Math.min(100, Math.max(0, progress)))}
          className="h-2 w-full overflow-hidden rounded-full bg-surface-3"
        >
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-300 ease-out"
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>
      </div>

      {/* Message */}
      {message && onDismiss && (
        <Button block variant="secondary" className="mt-4" onClick={onDismiss}>
          {message}
        </Button>
      )}
    </Dialog>
  );
}

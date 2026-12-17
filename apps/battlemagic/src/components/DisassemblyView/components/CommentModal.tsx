"use client";

/**
 * Add Comment Modal Component
 *
 * A reusable modal for adding/editing comments at a specific address in the disassembly view.
 * Comments are stored in the AnalysisContext and persist across sessions (when IndexedDB is added).
 */

import React from "react";
import { Button, Dialog, Field, Textarea } from "@battlewithbytes/ui";

export interface CommentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (comment: string) => void;
  onDelete?: () => void;
  address: number;
  currentComment: string;
  setCurrentComment: (comment: string) => void;
}

export default function CommentModal({
  isOpen,
  onClose,
  onSubmit,
  onDelete,
  address,
  currentComment,
  setCurrentComment,
}: CommentModalProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && e.ctrlKey) {
      e.preventDefault();
      onSubmit(currentComment);
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  const handleSubmitClick = () => {
    onSubmit(currentComment);
  };

  const handleDeleteClick = () => {
    if (onDelete) {
      onDelete();
    }
  };

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title={`Comment at 0x${address.toString(16).toUpperCase()}`}
      size="sm"
      footer={
        <>
          {onDelete && currentComment && (
            <Button
              variant="danger"
              size="sm"
              onClick={handleDeleteClick}
              className="mr-auto"
            >
              Delete
            </Button>
          )}
          <Button size="sm" onClick={onClose}>
            Cancel (Esc)
          </Button>
          <Button variant="primary" size="sm" onClick={handleSubmitClick}>
            Save (Ctrl+Enter)
          </Button>
        </>
      }
    >
      <Field
        label="Enter comment"
        hint="Press Ctrl+Enter to save, Esc to cancel"
      >
        <Textarea
          value={currentComment}
          onChange={(e) => setCurrentComment(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Add your comment here..."
          className="resize-none"
          rows={4}
          data-autofocus
        />
      </Field>
    </Dialog>
  );
}

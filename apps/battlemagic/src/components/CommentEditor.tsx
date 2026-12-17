"use client";

import React, { useId, useState } from "react";
import { Button, Dialog, Field, Select, Textarea } from "@battlewithbytes/ui";
import { CommentType } from "../lib/db/AnalysisDatabase";

interface CommentEditorProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (text: string, type: CommentType) => void;
  onDelete: (type: CommentType) => void;
  address: number;
  existingComments: Map<CommentType, string>;
  initialType: CommentType;
}

export default function CommentEditor({
  isOpen,
  onClose,
  onSubmit,
  onDelete,
  address,
  existingComments,
  initialType,
}: CommentEditorProps) {
  const [comment, setComment] = useState(
    existingComments.get(initialType) || "",
  );
  const formId = useId();
  const [commentType, setCommentType] = useState<CommentType>(initialType);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(comment, commentType);
    onClose();
  };

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title={`Comment at 0x${address.toString(16)}`}
      size="sm"
      footer={
        <>
          <Button
            variant="danger"
            size="sm"
            onClick={() => onDelete(commentType)}
          >
            Delete
          </Button>
          <Button size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" type="submit" form={formId}>
            Save
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-3">
        <Field label="Type">
          <Select
            value={commentType}
            onChange={(e) => setCommentType(e.target.value as CommentType)}
          >
            <option value="standard">Standard</option>
            <option value="repeatable">Repeatable</option>
            <option value="anterior">Anterior</option>
            <option value="block">Block</option>
          </Select>
        </Field>
        <Field label="Comment">
          <Textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Enter comment..."
            rows={4}
            data-autofocus
          />
        </Field>
      </form>
    </Dialog>
  );
}

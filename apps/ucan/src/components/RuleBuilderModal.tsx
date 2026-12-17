"use client";

/**
 * Rule Builder Modal (Protocol v2.0)
 *
 * Full-screen modal for creating and editing action rules
 * Provides more space and better UX than the cramped panel
 */

import React from "react";
import { Lightbulb, TriangleAlert } from "lucide-react";
import { Dialog } from "@battlewithbytes/ui";
import { ActionDefinition, ActionRule, CANMessage } from "../types";
import DynamicRuleBuilder from "./DynamicRuleBuilder";

interface RuleBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  actionDefinitions: ActionDefinition[];
  onAddRule: (command: string) => Promise<void>;
  isConnected: boolean;
  editingRule?: ActionRule | null; // If provided, we're editing
  prefilledMessage?: CANMessage | null; // If provided, prefill CAN ID from this message
}

export default function RuleBuilderModal({
  isOpen,
  onClose,
  actionDefinitions,
  onAddRule,
  isConnected,
  editingRule,
  prefilledMessage,
}: RuleBuilderModalProps) {
  const description = editingRule
    ? `Editing: ${editingRule.name}`
    : prefilledMessage
      ? `Building rule from CAN ID 0x${prefilledMessage.canId.toString(16).toUpperCase()}`
      : "Configure the board to automatically respond to triggers";

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title={editingRule ? "Edit action rule" : "Create action rule"}
      description={description}
      size="xl"
      footer={
        <p className="mr-auto flex items-center gap-1.5 text-xs text-ink-faint">
          <Lightbulb aria-hidden="true" className="size-3.5 shrink-0" />
          Rules execute automatically when their trigger conditions are met
        </p>
      }
    >
      {editingRule ? (
        <div className="mb-6 rounded-panel border border-warn/40 bg-warn/10 p-4">
          <p className="flex items-center gap-1.5 text-sm font-medium text-warn">
            <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
            Edit mode
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            Currently editing rule #{editingRule.id}. Modifying and saving will
            create a new rule. Delete the old rule manually if needed.
          </p>
        </div>
      ) : null}

      <DynamicRuleBuilder
        actionDefinitions={actionDefinitions}
        onAddRule={async (command) => {
          await onAddRule(command);
          onClose(); // Close modal after successful rule creation
        }}
        isConnected={isConnected}
        editingRule={editingRule}
        prefilledMessage={prefilledMessage}
      />
    </Dialog>
  );
}

"use client";

/**
 * Rules Panel Component
 *
 * UI for managing CAN message action rules
 */

import React, { useState } from "react";
import {
  ArrowLeft,
  Lightbulb,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  TriangleAlert,
  Zap,
} from "lucide-react";
import { Badge, Button, IconButton } from "@battlewithbytes/ui";
import { ActionRule, CANMessage, ActionDefinition } from "../types";
import DynamicRuleBuilder from "./DynamicRuleBuilder";

interface RulesPanelProps {
  isConnected: boolean;
  rules: ActionRule[];
  actionDefinitions: ActionDefinition[];
  onAddRule: (command: string) => Promise<void>;
  onDeleteRule: (ruleId: number) => void;
  onToggleRule: (ruleId: number) => void;
  onClearAllRules: () => void;
  onRefreshRules: () => void;
  prefilledMessage?: CANMessage | null;
}

export default function RulesPanel({
  isConnected,
  rules,
  actionDefinitions,
  onAddRule,
  onDeleteRule,
  onToggleRule,
  onClearAllRules,
  onRefreshRules,
  prefilledMessage,
}: RulesPanelProps) {
  const [showBuilder, setShowBuilder] = useState(false);

  return (
    <div className="p-4 bg-ground space-y-4 max-h-[580px] overflow-y-auto">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-lg font-semibold text-violet flex items-center gap-2">
          <Zap aria-hidden="true" className="size-4" />
          Action rules
        </h2>
        {!isConnected && (
          <span className="flex items-center gap-1 text-xs text-danger">
            <TriangleAlert aria-hidden="true" className="size-3.5" />
            Not connected
          </span>
        )}
      </div>

      {/* Info Section */}
      {!showBuilder && (
        <div className="p-3 bg-violet/10 border border-violet/30 rounded-control text-sm text-violet">
          <p className="mb-2">
            Action rules allow CAN messages to automatically trigger hardware
            responses on your board.
          </p>
          <p className="flex items-center gap-1.5 text-xs text-violet/80">
            <Lightbulb aria-hidden="true" className="size-3.5 shrink-0" />
            Configure rules below or right-click a message in the log
          </p>
        </div>
      )}

      {/* Prefilled Message Info */}
      {prefilledMessage && !showBuilder && (
        <div className="p-3 bg-accent/10 border border-accent/30 rounded-control text-sm">
          <p className="text-accent mb-2 font-semibold">
            Building rule from captured packet:
          </p>
          <div className="font-mono text-xs text-accent">
            <div>
              CAN ID: 0x
              {prefilledMessage.canId
                .toString(16)
                .toUpperCase()
                .padStart(3, "0")}
            </div>
            <div>
              Data:{" "}
              {Array.from(prefilledMessage.data)
                .map((b) => b.toString(16).toUpperCase().padStart(2, "0"))
                .join(" ")}
            </div>
            <div>Length: {prefilledMessage.length} bytes</div>
          </div>
        </div>
      )}

      {/* Rule Builder Toggle */}
      {!showBuilder ? (
        <Button
          variant="primary"
          block
          icon={<Plus aria-hidden="true" />}
          onClick={() => setShowBuilder(true)}
          disabled={!isConnected || actionDefinitions.length === 0}
        >
          Create new rule
        </Button>
      ) : (
        <div className="space-y-4">
          <Button
            block
            icon={<ArrowLeft aria-hidden="true" />}
            onClick={() => setShowBuilder(false)}
          >
            Back to rules list
          </Button>

          <DynamicRuleBuilder
            actionDefinitions={actionDefinitions}
            onAddRule={async (command) => {
              await onAddRule(command);
              setShowBuilder(false);
            }}
            isConnected={isConnected}
          />
        </div>
      )}

      {/* Rules List */}
      {!showBuilder && (
        <>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-violet">
              Active rules ({rules.length})
            </h3>
            <div className="flex gap-2">
              <Button
                size="xs"
                icon={<RefreshCw aria-hidden="true" />}
                onClick={onRefreshRules}
                disabled={!isConnected}
                title="Refresh rules from device"
              >
                Refresh
              </Button>
              {rules.length > 0 && (
                <Button
                  size="xs"
                  variant="danger"
                  icon={<Trash2 aria-hidden="true" />}
                  onClick={onClearAllRules}
                  disabled={!isConnected}
                  title="Clear all rules"
                >
                  Clear all
                </Button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            {rules.length === 0 ? (
              <div className="p-6 text-center text-ink-faint border border-line rounded-control bg-surface/30">
                <p className="text-sm">No rules configured</p>
                <p className="text-xs mt-1 text-ink-faint">
                  {actionDefinitions.length === 0
                    ? "Connect to a device to load available actions"
                    : 'Click "Create new rule" to get started'}
                </p>
              </div>
            ) : (
              rules.map((rule) => (
                <RuleCard
                  key={rule.id}
                  rule={rule}
                  onToggle={() => onToggleRule(rule.id)}
                  onDelete={() => onDeleteRule(rule.id)}
                />
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Individual rule card component
 */
interface RuleCardProps {
  rule: ActionRule;
  onToggle: () => void;
  onDelete: () => void;
}

function RuleCard({ rule, onToggle, onDelete }: RuleCardProps) {
  return (
    <div
      className={`p-3 border rounded-control transition-colors ${
        rule.enabled
          ? "bg-violet/10 border-violet/30"
          : "bg-surface/30 border-line"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          {/* Rule Name and Status */}
          <div className="flex items-center gap-2 mb-2">
            <h3 className="font-semibold text-ink text-sm truncate">
              {rule.name || `Rule ${rule.id}`}
            </h3>
            <Badge tone={rule.enabled ? "accent" : "neutral"}>
              {rule.enabled ? "Active" : "Disabled"}
            </Badge>
          </div>

          {/* Rule Details */}
          <div className="space-y-1 text-xs font-mono">
            <div className="text-ink-muted">
              <span className="text-ink-faint">ID:</span>{" "}
              <span className="text-violet">
                0x{rule.canId.toString(16).toUpperCase()}
              </span>
            </div>
            <div className="text-ink-muted">
              <span className="text-ink-faint">Action:</span>{" "}
              <span className="text-violet">{rule.actionType}</span>
            </div>
            {rule.params && rule.params.length > 0 && (
              <div className="text-ink-muted">
                <span className="text-ink-faint">Params:</span>{" "}
                <span className="text-violet">{rule.params.join(", ")}</span>
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-1 flex-shrink-0">
          <IconButton
            label={rule.enabled ? "Disable rule" : "Enable rule"}
            size="sm"
            onClick={onToggle}
          >
            {rule.enabled ? (
              <Pause aria-hidden="true" />
            ) : (
              <Play aria-hidden="true" />
            )}
          </IconButton>
          <IconButton
            label="Delete rule"
            size="sm"
            className="hover:text-danger"
            onClick={onDelete}
          >
            <Trash2 aria-hidden="true" />
          </IconButton>
        </div>
      </div>
    </div>
  );
}

"use client";

/**
 * Action Rule Builder Component
 *
 * Dynamic UI for creating action rules based on board capabilities
 * Shows/hides options based on what the connected board supports
 */

import React, { useState, useEffect } from "react";
import { Check, Pencil, Plus, X } from "lucide-react";
import {
  Badge,
  Button,
  Field,
  IconButton,
  Input,
  Select,
} from "@battlewithbytes/ui";
import { BoardCapabilities, ActionRule } from "../types";

interface ActionRuleBuilderProps {
  capabilities: BoardCapabilities | undefined;
  supportedActions: string[];
  existingRules: ActionRule[];
  onAddRule: (rule: ActionRule) => void;
  onRemoveRule: (ruleId: number) => void;
  onClearAllRules?: () => void; // Clear all rules
  isConnected: boolean;
  prefilledCanId?: string; // Pre-fill CAN ID from context menu
  onClearPrefilledCanId?: () => void; // Clear the prefilled CAN ID after use
}

export default function ActionRuleBuilder({
  capabilities,
  supportedActions,
  existingRules,
  onAddRule,
  onRemoveRule,
  onClearAllRules,
  isConnected,
  prefilledCanId,
  onClearPrefilledCanId,
}: ActionRuleBuilderProps) {
  const [canId, setCanId] = useState<string>("0x100");
  const [actionType, setActionType] = useState<string>("");
  const [paramSource, setParamSource] = useState<"fixed" | "candata">("fixed");
  const [pin, setPin] = useState<string>("13");
  const [pwmDuty, setPwmDuty] = useState<string>("128");
  const [neoR, setNeoR] = useState<string>("255");
  const [neoG, setNeoG] = useState<string>("0");
  const [neoB, setNeoB] = useState<string>("0");
  const [sendCanId, setSendCanId] = useState<string>("0x200");
  const [sendData, setSendData] = useState<string>("AA,BB,CC,DD");
  const [description, setDescription] = useState<string>("");
  const [highlightCanId, setHighlightCanId] = useState<boolean>(false);
  const [editingRuleId, setEditingRuleId] = useState<number | null>(null);

  // Auto-select first supported action when capabilities load
  useEffect(() => {
    if (supportedActions.length > 0 && !actionType) {
      setActionType(supportedActions[0]);
    }
  }, [supportedActions, actionType]);

  // Handle pre-filled CAN ID from context menu
  useEffect(() => {
    if (prefilledCanId) {
      setCanId(prefilledCanId);
      setHighlightCanId(true);
      // Show visual feedback that the field was updated
      console.log("CAN ID pre-filled from packet:", prefilledCanId);

      // Remove highlight after 1 second
      setTimeout(() => {
        setHighlightCanId(false);
      }, 1000);

      // Clear the prefilled value after a short delay
      if (onClearPrefilledCanId) {
        setTimeout(() => {
          onClearPrefilledCanId();
        }, 100);
      }
    }
  }, [prefilledCanId, onClearPrefilledCanId]);

  const handleEditRule = (rule: ActionRule) => {
    console.log("Edit rule - full rule object:", rule);
    console.log("Edit rule - params:", rule.params);

    // Load rule data into form
    setCanId(rule.canId.toString());
    setActionType(rule.actionType);
    setParamSource(rule.paramSource || "fixed");
    setDescription(rule.name || "");

    // Parse parameters based on action type
    const params = rule.params || [];
    switch (rule.actionType) {
      case "GPIO_SET":
      case "GPIO_CLEAR":
      case "GPIO_TOGGLE":
      case "ADC_READ":
        if (params[0]) setPin(params[0]);
        break;

      case "PWM_SET": {
        if (params[0]) setPin(params[0]);
        if (params[1]) setPwmDuty(params[1]);
        break;
      }

      case "NEOPIXEL_COLOR": {
        if (params[0]) setNeoR(params[0]);
        if (params[1]) setNeoG(params[1]);
        if (params[2]) setNeoB(params[2]);
        break;
      }

      case "CAN_SEND": {
        if (params[0]) setSendCanId(params[0]);
        if (params.length > 1) setSendData(params.slice(1).join(","));
        break;
      }

      case "ADC_READ_SEND": {
        if (params[0]) setPin(params[0]);
        if (params[1]) setSendCanId(params[1]);
        break;
      }
    }

    setEditingRuleId(rule.id);
    console.log("Editing rule:", rule);

    // Scroll to top of the form
    setTimeout(() => {
      const formElement = document.querySelector(".action-rule-form");
      if (formElement) {
        formElement.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 100);
  };

  const handleCancelEdit = () => {
    setEditingRuleId(null);
    // Reset form to defaults
    setCanId("0x100");
    setActionType("");
    setParamSource("fixed");
    setPin("13");
    setPwmDuty("128");
    setNeoR("255");
    setNeoG("0");
    setNeoB("0");
    setSendCanId("0x200");
    setSendData("AA,BB,CC,DD");
    setDescription("");
  };

  const handleAddRule = () => {
    if (!actionType || !isConnected || !capabilities) {
      return;
    }

    // Get pin counts (with fallback to legacy fields)
    const gpioCount = capabilities.gpio?.total ?? capabilities.gpioCount ?? 0;
    const pwmCount = capabilities.gpio?.pwm ?? capabilities.pwmCount ?? 0;
    const adcCount = capabilities.gpio?.adc ?? capabilities.adcCount ?? 0;

    // Determine rule ID - use existing if editing, or find next available
    let ruleId: number;
    if (editingRuleId !== null) {
      ruleId = editingRuleId;
    } else {
      // Find next available rule ID
      const usedIds = existingRules.map((r) => r.id);
      let nextId = 1;
      while (usedIds.includes(nextId)) {
        nextId++;
      }
      ruleId = nextId;

      // Check if we've hit max rules (only when adding new)
      if (
        capabilities.max_rules &&
        existingRules.length >= capabilities.max_rules
      ) {
        alert(
          `Maximum of ${capabilities.max_rules} rules reached for this board`,
        );
        return;
      }
    }

    // Build parameters based on action type
    let parameters = "";
    try {
      switch (actionType) {
        case "GPIO_SET":
        case "GPIO_CLEAR":
        case "GPIO_TOGGLE":
          const gpioPin = parseInt(pin, 10);
          if (isNaN(gpioPin) || gpioPin >= gpioCount) {
            alert(`Invalid GPIO pin. Must be 0-${gpioCount - 1}`);
            return;
          }
          parameters = pin;
          break;

        case "PWM_SET": {
          const pwmPin = parseInt(pin, 10);
          const duty = parseInt(pwmDuty, 10);
          if (isNaN(pwmPin) || pwmPin >= pwmCount) {
            alert(`Invalid PWM pin. Must be 0-${pwmCount - 1}`);
            return;
          }
          if (isNaN(duty) || duty < 0 || duty > 255) {
            alert("PWM duty cycle must be 0-255");
            return;
          }
          parameters = `${pwmPin},${duty}`;
          break;
        }

        case "NEOPIXEL_COLOR": {
          const r = parseInt(neoR, 10);
          const g = parseInt(neoG, 10);
          const b = parseInt(neoB, 10);
          if (
            isNaN(r) ||
            r < 0 ||
            r > 255 ||
            isNaN(g) ||
            g < 0 ||
            g > 255 ||
            isNaN(b) ||
            b < 0 ||
            b > 255
          ) {
            alert("RGB values must be 0-255");
            return;
          }
          parameters = `${r},${g},${b}`;
          break;
        }

        case "NEOPIXEL_OFF":
          parameters = "0";
          break;

        case "CAN_SEND": {
          // Validate send CAN ID
          if (!sendCanId.match(/^0x[0-9A-Fa-f]+$/)) {
            alert("Send CAN ID must be in format 0xXXX");
            return;
          }
          // Validate data format (hex bytes separated by commas)
          const dataBytes = sendData.split(",").map((b) => b.trim());
          if (dataBytes.length > 8) {
            alert("CAN data cannot exceed 8 bytes");
            return;
          }
          for (const byte of dataBytes) {
            if (!byte.match(/^[0-9A-Fa-f]{1,2}$/)) {
              alert("Data must be hex bytes (e.g., AA,BB,CC,DD)");
              return;
            }
          }
          parameters = `${sendCanId},${sendData}`;
          break;
        }

        case "ADC_READ_SEND": {
          const adcPin = parseInt(pin, 10);
          if (isNaN(adcPin) || adcPin >= adcCount) {
            alert(`Invalid ADC pin. Must be 0-${adcCount - 1}`);
            return;
          }
          if (!sendCanId.match(/^0x[0-9A-Fa-f]+$/)) {
            alert("Send CAN ID must be in format 0xXXX");
            return;
          }
          parameters = `${adcPin},${sendCanId}`;
          break;
        }

        case "ADC_READ":
          const adcReadPin = parseInt(pin, 10);
          if (isNaN(adcReadPin) || adcReadPin >= adcCount) {
            alert(`Invalid ADC pin. Must be 0-${adcCount - 1}`);
            return;
          }
          parameters = pin;
          break;

        default:
          alert("Action type not yet implemented in UI");
          return;
      }

      const rule: ActionRule = {
        id: ruleId,
        name: description || `Rule ${ruleId}`,
        canId: parseInt(canId.replace("0x", ""), 16),
        canMask: 0xffffffff, // Default to exact match
        dataLength: 0, // Default to any length
        actionType: actionType,
        paramSource: paramSource, // Protocol v2.0 - fixed or candata
        params:
          paramSource === "candata"
            ? []
            : parameters.split(",").map((p) => p.trim()),
        enabled: true,
      };

      onAddRule(rule);

      // Reset form for next rule
      if (editingRuleId !== null) {
        // After editing, reset to empty form
        setEditingRuleId(null);
        setCanId("0x100");
        setActionType("");
        setParamSource("fixed");
        setDescription("");
      } else {
        // After adding, increment CAN ID for convenience
        setCanId(
          `0x${(parseInt(canId.replace("0x", ""), 16) + 1).toString(16).toUpperCase()}`,
        );
      }
    } catch (error) {
      console.error("Error adding rule:", error);
      alert("Failed to add rule. Check console for details.");
    }
  };

  if (!isConnected || !capabilities) {
    return (
      <div className="bg-surface border border-line rounded-panel p-4">
        <h3 className="text-lg font-semibold text-ink mb-3">
          Action Rule Builder
        </h3>
        <p className="text-ink-faint text-sm">
          Connect to a board to create action rules
        </p>
      </div>
    );
  }

  const gpioMax = (capabilities.gpio?.total ?? capabilities.gpioCount ?? 1) - 1;
  const pwmMax = (capabilities.gpio?.pwm ?? capabilities.pwmCount ?? 1) - 1;
  const adcMax = (capabilities.gpio?.adc ?? capabilities.adcCount ?? 1) - 1;
  const ruleLimitReached =
    capabilities.max_rules !== undefined &&
    existingRules.length >= capabilities.max_rules;
  const isFixed = paramSource === "fixed";

  /** A 0-255 slider paired with a number box. */
  const renderByteField = (
    label: string,
    value: string,
    onChange: (value: string) => void,
  ) => (
    <Field label={label}>
      <div className="space-y-1">
        <input
          type="range"
          data-ui="range"
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          min="0"
          max="255"
          className="w-full accent-accent"
        />
        <Input
          type="number"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          min="0"
          max="255"
        />
      </div>
    </Field>
  );

  return (
    <div
      className={`action-rule-form space-y-4 rounded-panel border bg-surface p-4 ${
        editingRuleId !== null
          ? "border-info ring-1 ring-info/40"
          : "border-line"
      }`}
    >
      <div>
        <h3 className="mb-1 font-mono text-sm font-semibold text-ink">
          {editingRuleId !== null
            ? `Editing rule #${editingRuleId}`
            : "Action rule builder"}
        </h3>
        <p className="text-xs text-ink-muted">
          {existingRules.length} / {capabilities.max_rules || "?"} rules used
        </p>
      </div>

      <div>
        <Field label="CAN ID (trigger)">
          <Input
            type="text"
            value={canId}
            onChange={(e) => setCanId(e.target.value)}
            className={highlightCanId ? "border-accent ring-1 ring-accent" : ""}
            placeholder="0x100"
          />
        </Field>
        {highlightCanId && (
          <p className="mt-1 flex items-center gap-1 text-xs text-accent">
            <Check aria-hidden="true" className="size-3.5" />
            Pre-filled from packet
          </p>
        )}
      </div>

      <Field label="Action type">
        <Select
          value={actionType}
          onChange={(e) => setActionType(e.target.value)}
        >
          <option value="">Select action...</option>
          {supportedActions.map((action) => (
            <option key={action} value={action}>
              {action.replace(/_/g, " ")}
            </option>
          ))}
        </Select>
      </Field>

      {/* Parameter Source (Protocol v2.0) */}
      {actionType && (
        <div>
          <div className="mb-2 text-xs font-medium text-ink-muted">
            Parameter source
          </div>
          <div className="flex gap-4">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="radio"
                data-ui="radio"
                name="paramSource"
                value="fixed"
                checked={paramSource === "fixed"}
                onChange={(e) =>
                  setParamSource(e.target.value as "fixed" | "candata")
                }
                className="size-4 accent-accent"
              />
              <span className="text-sm text-ink">Fixed</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="radio"
                data-ui="radio"
                name="paramSource"
                value="candata"
                checked={paramSource === "candata"}
                onChange={(e) =>
                  setParamSource(e.target.value as "fixed" | "candata")
                }
                className="size-4 accent-accent"
              />
              <span className="text-sm text-ink">CAN data</span>
            </label>
          </div>
          <p className="mt-1 text-xs text-ink-faint">
            {paramSource === "fixed"
              ? "Use fixed parameter values defined below"
              : "Extract parameters from incoming CAN message data"}
          </p>
        </div>
      )}

      {/* Dynamic Parameters based on Action Type */}
      {actionType &&
        isFixed &&
        (actionType === "GPIO_SET" ||
          actionType === "GPIO_CLEAR" ||
          actionType === "GPIO_TOGGLE") && (
          <Field label={`GPIO pin (0-${gpioMax})`}>
            <Input
              type="number"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              min="0"
              max={gpioMax}
            />
          </Field>
        )}

      {actionType === "PWM_SET" && isFixed && (
        <>
          <Field label={`PWM pin (0-${pwmMax})`}>
            <Input
              type="number"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              min="0"
              max={pwmMax}
            />
          </Field>
          {renderByteField(
            `Duty cycle (0-255) - ${Math.round((parseInt(pwmDuty) / 255) * 100)}%`,
            pwmDuty,
            setPwmDuty,
          )}
        </>
      )}

      {actionType === "NEOPIXEL_COLOR" && isFixed && (
        <div className="space-y-3">
          <div className="rounded-control border border-line bg-surface-2 p-3">
            <div className="mb-2 text-xs text-ink-faint">Color preview</div>
            <div
              className="h-12 w-full rounded-control border border-line"
              style={{ backgroundColor: `rgb(${neoR}, ${neoG}, ${neoB})` }}
            />
          </div>
          {renderByteField("Red (0-255)", neoR, setNeoR)}
          {renderByteField("Green (0-255)", neoG, setNeoG)}
          {renderByteField("Blue (0-255)", neoB, setNeoB)}
        </div>
      )}

      {actionType === "CAN_SEND" && isFixed && (
        <>
          <Field label="Send CAN ID" hint="CAN ID to send when trigger fires">
            <Input
              type="text"
              value={sendCanId}
              onChange={(e) => setSendCanId(e.target.value)}
              placeholder="0x200"
            />
          </Field>
          <Field
            label="Data (hex bytes, comma-separated)"
            hint="Max 8 bytes (e.g., AA,BB,CC,DD,EE,FF,00,11)"
          >
            <Input
              type="text"
              value={sendData}
              onChange={(e) => setSendData(e.target.value.toUpperCase())}
              placeholder="AA,BB,CC,DD"
            />
          </Field>
        </>
      )}

      {actionType === "ADC_READ" && isFixed && (
        <Field
          label={`ADC pin (A0-A${adcMax})`}
          hint="Read analog value when CAN message received"
        >
          <Input
            type="number"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            min="0"
            max={adcMax}
          />
        </Field>
      )}

      {actionType === "ADC_READ_SEND" && isFixed && (
        <>
          <Field label={`ADC pin (A0-A${adcMax})`}>
            <Input
              type="number"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              min="0"
              max={adcMax}
            />
          </Field>
          <Field
            label="Send result to CAN ID"
            hint="ADC value will be sent as CAN message"
          >
            <Input
              type="text"
              value={sendCanId}
              onChange={(e) => setSendCanId(e.target.value)}
              placeholder="0x300"
            />
          </Field>
        </>
      )}

      {/* Optional Description */}
      {actionType && (
        <Field label="Description (optional)">
          <Input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g., Toggle LED on heartbeat"
          />
        </Field>
      )}

      {/* Add/Update Buttons */}
      {editingRuleId !== null ? (
        <div className="flex gap-2">
          <Button
            variant="primary"
            className="flex-1"
            icon={<Check aria-hidden="true" />}
            onClick={handleAddRule}
            disabled={!actionType}
          >
            Update rule
          </Button>
          <Button onClick={handleCancelEdit}>Cancel</Button>
        </div>
      ) : (
        <Button
          variant="primary"
          block
          icon={ruleLimitReached ? undefined : <Plus aria-hidden="true" />}
          onClick={handleAddRule}
          disabled={!actionType || ruleLimitReached}
        >
          {ruleLimitReached ? "Max rules reached" : "Add rule"}
        </Button>
      )}

      {/* Existing Rules List */}
      {existingRules.length > 0 && (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Active rules
            </h4>
            {onClearAllRules && (
              <Button
                size="xs"
                variant="danger"
                onClick={onClearAllRules}
                title="Clear all rules"
              >
                Clear all
              </Button>
            )}
          </div>
          <div className="space-y-2">
            {existingRules.map((rule) => (
              <div
                key={rule.id}
                className={`rounded-control border bg-surface-2 p-3 ${
                  rule.enabled ? "border-accent/40" : "border-line"
                }`}
              >
                <div className="mb-2 flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`size-2 rounded-full ${rule.enabled ? "bg-accent" : "bg-ink-faint"}`}
                      />
                      <span className="font-mono text-sm text-ink">
                        0x{rule.canId.toString(16).toUpperCase()}
                      </span>
                      <Badge tone="info">#{rule.id}</Badge>
                    </div>
                    <div className="mt-1 text-xs text-ink-muted">
                      {rule.actionType.replace(/_/g, " ")}
                      <Badge tone="violet" className="ml-2">
                        {rule.paramSource === "candata" ? "CAN data" : "Fixed"}
                      </Badge>
                    </div>
                    {rule.name && (
                      <div className="mt-1 text-xs italic text-ink-faint">
                        {rule.name}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <IconButton
                      label="Edit rule"
                      size="xs"
                      onClick={() => handleEditRule(rule)}
                    >
                      <Pencil aria-hidden="true" />
                    </IconButton>
                    <IconButton
                      label="Remove rule"
                      size="xs"
                      className="hover:text-danger"
                      onClick={() => onRemoveRule(rule.id)}
                    >
                      <X aria-hidden="true" />
                    </IconButton>
                  </div>
                </div>
                <div className="rounded-control bg-ground px-2 py-1">
                  <span className="font-mono text-xs text-ink-faint">
                    {rule.params?.join(", ")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import React, { useState, useCallback } from "react";
import {
  parseValueWithSuffix,
  formatValueWithSuffix,
  isValidVoltage,
  getParameterWarning,
  getParameterTooltip,
} from "@battlewithbytes/utils/inputUtils";
import { Field, Input, Select, Tooltip } from "@battlewithbytes/ui";
import mosfetData from "./mosfetData.json";

interface MosfetPreset {
  vth: number;
  rds_on: number;
  Id: string;
  P_max: string;
  Vds_max: string;
  Vgs_max: string;
}

type ChannelType = "n-channel" | "p-channel";

interface MosfetConfigurationProps {
  channelType: ChannelType;
  mosfetName: string;
  mosfetDetails: { vth: string; rds_on: string };
  inputValues: {
    vg: string;
    vcc: string;
    vs: string;
    loadResistance: string;
  };
  onDetailsChange: (
    name: string,
    details: { vth: string; rds_on: string },
  ) => void;
  onInputChange: (name: string, value: string) => void;
}

interface VoltageField {
  name: "vg" | "vcc" | "vs" | "loadResistance";
  label: string;
  placeholder: string;
  /** Extra hint line under the input */
  hint?: string;
  /** Show the SI-suffix helper line */
  siSuffixes?: boolean;
}

/** Per-channel copy differences live here; the markup is shared. */
const CHANNEL_CONFIG: Record<
  ChannelType,
  {
    vthPlaceholder: string;
    vthHint?: string;
    fields: VoltageField[];
  }
> = {
  "n-channel": {
    vthPlaceholder: "Enter threshold voltage",
    fields: [
      {
        name: "vg",
        label: "Gate voltage (Vg)",
        placeholder: "Enter gate voltage",
      },
      {
        name: "vcc",
        label: "Supply voltage (Vcc)",
        placeholder: "Enter supply voltage",
      },
      {
        name: "vs",
        label: "Source voltage (Vs)",
        placeholder: "Usually 0 V (ground)",
      },
      {
        name: "loadResistance",
        label: "Load resistance",
        placeholder: "Enter load resistance",
        siSuffixes: true,
      },
    ],
  },
  "p-channel": {
    vthPlaceholder: "e.g. -2 (must be negative)",
    vthHint: "For a P-channel MOSFET, Vth is negative.",
    fields: [
      {
        name: "vg",
        label: "Gate voltage (Vg)",
        placeholder: "Enter gate voltage",
      },
      {
        name: "vs",
        label: "Source voltage (Vs, connects to supply)",
        placeholder: "Enter voltage at Source (usually Vcc)",
        hint: "For high-side switching, Vs is typically connected to the positive supply (Vcc).",
      },
      {
        name: "loadResistance",
        label: "Load resistance",
        placeholder: "Enter load resistance",
        siSuffixes: true,
      },
    ],
  },
};

export default function MosfetConfiguration({
  channelType,
  mosfetName,
  mosfetDetails,
  inputValues,
  onDetailsChange,
  onInputChange,
}: MosfetConfigurationProps) {
  const presets = mosfetData.mosfets[channelType] as Record<
    string,
    MosfetPreset
  >;
  const config = CHANNEL_CONFIG[channelType];
  const [warnings, setWarnings] = useState<{ [key: string]: string }>({});

  const handleMosfetSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedName = e.target.value;
    setWarnings({});
    if (selectedName === "" || selectedName === "custom") {
      onDetailsChange(selectedName, { vth: "", rds_on: "" });
      return;
    }

    const selected = presets[selectedName];
    onDetailsChange(selectedName, {
      vth: selected.vth.toString(),
      rds_on: selected.rds_on.toString(),
    });
  };

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const { name, value } = e.target;

      const isValid =
        value === "" || name === "loadResistance" || isValidVoltage(value);

      if (isValid) {
        onInputChange(name, value);
        const warning = getParameterWarning(name, value);
        setWarnings((prev) => ({ ...prev, [name]: warning || "" }));
      }
    },
    [onInputChange],
  );

  const handleCustomParamChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const { name, value } = e.target;

      const isValid =
        value === "" || name === "rds_on" || isValidVoltage(value);

      if (isValid) {
        onDetailsChange("custom", { ...mosfetDetails, [name]: value });
        const warning = getParameterWarning(name, value);
        setWarnings((prev) => ({ ...prev, [name]: warning || "" }));
      }
    },
    [mosfetDetails, onDetailsChange],
  );

  const SI_HINT = "Suffixes k, M, m and u/µ work.";

  /** The line under a field: its warning if there is one, else its hint. */
  const hintFor = (name: string, hint?: string) =>
    warnings[name] ? <span className="text-warn">{warnings[name]}</span> : hint;

  const renderVoltageFields = () =>
    config.fields.map((field) => (
      <Field
        key={field.name}
        label={field.label}
        hint={hintFor(
          field.name,
          [field.hint, field.siSuffixes ? SI_HINT : undefined]
            .filter(Boolean)
            .join(" ") || undefined,
        )}
      >
        <Tooltip block text={getParameterTooltip(field.name)}>
          <Input
            type="text"
            inputMode={field.siSuffixes ? "text" : "decimal"}
            name={field.name}
            value={inputValues[field.name]}
            onChange={handleInputChange}
            placeholder={field.placeholder}
          />
        </Tooltip>
      </Field>
    ));

  return (
    <div className="space-y-4">
      <Field label="MOSFET">
        <Select value={mosfetName} onChange={handleMosfetSelect}>
          <option value="">Select a MOSFET</option>
          <option value="custom">Custom (enter values)</option>
          {Object.keys(presets).map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </Select>
      </Field>

      {mosfetName === "custom" ? (
        <>
          <Field
            label="Threshold voltage (Vth)"
            hint={hintFor("vth", config.vthHint)}
          >
            <Tooltip block text={getParameterTooltip("vth")}>
              <Input
                type="text"
                name="vth"
                value={mosfetDetails.vth}
                onChange={handleCustomParamChange}
                placeholder={config.vthPlaceholder}
              />
            </Tooltip>
          </Field>

          <Field
            label="On resistance (Rds_on)"
            hint={hintFor("rds_on", SI_HINT)}
          >
            <Tooltip block text={getParameterTooltip("rds_on")}>
              <Input
                type="text"
                name="rds_on"
                value={mosfetDetails.rds_on}
                onChange={handleCustomParamChange}
                placeholder="e.g. 22m"
              />
            </Tooltip>
          </Field>

          {renderVoltageFields()}
        </>
      ) : mosfetName ? (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Threshold voltage (Vth)">
              <Tooltip block text={getParameterTooltip("vth")}>
                <Input
                  type="text"
                  readOnly
                  className="text-ink-muted"
                  value={formatValueWithSuffix(
                    parseFloat(mosfetDetails.vth || "NaN"),
                    "V",
                  )}
                />
              </Tooltip>
            </Field>
            <Field label="On resistance (Rds_on)">
              <Tooltip block text={getParameterTooltip("rds_on")}>
                <Input
                  type="text"
                  readOnly
                  className="text-ink-muted"
                  value={formatValueWithSuffix(
                    parseValueWithSuffix(mosfetDetails.rds_on || "0"),
                    "Ω",
                  )}
                />
              </Tooltip>
            </Field>
          </div>

          {renderVoltageFields()}
        </>
      ) : (
        <p className="text-sm text-ink-faint">
          Choose a part, or Custom to enter your own threshold voltage and on
          resistance.
        </p>
      )}
    </div>
  );
}

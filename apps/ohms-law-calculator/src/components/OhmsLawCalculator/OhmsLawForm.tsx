"use client";

import React, { useState } from "react";
import {
  Button,
  Field,
  Input,
  Kbd,
  Select,
  Tooltip,
} from "@battlewithbytes/ui";
import {
  // Import necessary functions from the corrected inputUtils
  isValidNumberInput,
  isValidVoltage, // Use if specific validation needed beyond basic number
  isValidResistance, // Use if specific validation needed beyond basic number
  parseValueWithSuffix, // Use for parsing before warning checks
  getParameterWarning,
  getParameterTooltip,
  // FieldType // Removed as validateFieldInput/parseFieldValue are removed
} from "@battlewithbytes/utils/inputUtils";
import type { OhmsLawValues } from "@/types/tools";

interface OhmsLawFormProps {
  values: OhmsLawValues;
  onValueChange: (name: string, value: string) => void;
  onCalculate: (
    calculationMode: "voltage" | "current" | "resistance" | "power",
  ) => void;
  onClear: () => void;
}

type FieldName = keyof OhmsLawValues;

/** The four Ohm's-law quantities; the one being solved for is hidden. */
const FIELDS: ReadonlyArray<{
  name: FieldName;
  label: string;
  placeholder: string;
}> = [
  { name: "voltage", label: "Voltage (V)", placeholder: "Enter voltage" },
  {
    name: "current",
    label: "Current (I)",
    placeholder: "e.g., 5 (5A), 5m or 5mA (5mA)",
  },
  {
    name: "resistance",
    label: "Resistance (R)",
    placeholder: "e.g., 5 (5Ω), 1k (1kΩ)",
  },
  {
    name: "power",
    label: "Power (P)",
    placeholder: "e.g., 5 (5W), 10m (10mW)",
  },
];

const OhmsLawForm: React.FC<OhmsLawFormProps> = ({
  values,
  onValueChange,
  onCalculate,
  onClear,
}) => {
  const [calculationMode, setCalculationMode] = useState<
    "voltage" | "current" | "resistance" | "power"
  >("voltage");
  const [warnings, setWarnings] = useState<{ [key: string]: string }>({
    voltage: "",
    current: "",
    resistance: "",
    power: "",
  });

  // Count how many fields have values
  const filledFieldsCount = Object.values(values).filter(
    (value) => value.trim() !== "",
  ).length;

  // Determine which fields have values (excluding the calculation mode)
  const filledFields = Object.entries(values)
    .filter(([key, value]) => key !== calculationMode && value.trim() !== "")
    .map(([key]) => key);

  // Determine if a field should be disabled
  const shouldDisableField = (fieldName: string) => {
    if (fieldName === calculationMode) return false; // Never disable the calculated field
    return filledFieldsCount >= 2 && !filledFields.includes(fieldName);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const fieldType = name as keyof OhmsLawValues; // Get field type from name

    // --- Basic Input Filtering (Optional but good UX) ---
    let allowUpdate = false;
    if (value === "") {
      allowUpdate = true; // Always allow clearing
    } else if (fieldType === "voltage") {
      allowUpdate = isValidVoltage(value);
    } else if (fieldType === "resistance") {
      allowUpdate = isValidResistance(value);
    } else {
      // For current, power, or others
      allowUpdate = isValidNumberInput(value); // Use the general validator
    }
    // --- End Basic Input Filtering ---

    if (allowUpdate) {
      onValueChange(name, value); // Update parent state

      // Check for warnings only if the field has a potentially valid value
      if (value.trim() !== "") {
        // Use parseValueWithSuffix to get a number for the warning check
        const parsedValue = parseValueWithSuffix(value);
        // Pass the field name directly to getParameterWarning
        const warning = getParameterWarning(fieldType, parsedValue); // Pass parsed number
        setWarnings((prev) => ({
          ...prev,
          [name]: warning || "", // Ensure empty string if no warning
        }));
      } else {
        // Clear warning if field is empty
        setWarnings((prev) => ({
          ...prev,
          [name]: "",
        }));
      }
    }
    // If !allowUpdate, the input change is ignored, preventing invalid characters
    // (Adjust this behavior if you prefer looser input filtering)
  };

  // Removed formatCurrentDisplay function - Input displays raw value

  const handleModeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    // Cast the value to the specific literal type union
    setCalculationMode(
      e.target.value as "voltage" | "current" | "resistance" | "power",
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Check if exactly two fields are filled before calculating
    if (filledFieldsCount === 2) {
      onCalculate(calculationMode);
    } else {
      // Optionally provide feedback if not exactly 2 fields are filled
      console.warn("Calculation requires exactly 2 input values.");
      // You could update a status message here instead of console logging
    }
  };

  const getTooltip = (name: string) => {
    return getParameterTooltip(name);
  };

  const modeLabel =
    calculationMode.charAt(0).toUpperCase() + calculationMode.slice(1);

  // --- JSX Structure ---
  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Field label="Solve for">
        <Select value={calculationMode} onChange={handleModeChange}>
          <option value="voltage">Voltage (V)</option>
          <option value="current">Current (I)</option>
          <option value="resistance">Resistance (R)</option>
          <option value="power">Power (P)</option>
        </Select>
      </Field>

      <div className="rounded-control border border-line bg-surface-2 p-4 text-sm text-ink-muted">
        <p>
          Enter <strong className="text-ink">exactly two</strong> of the other
          values. Suffixes k, M, G, m and u/µ work:
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5 font-mono text-xs">
          <li>
            Current: <Kbd>5</Kbd> is 5 A, <Kbd>5m</Kbd> is 5 mA, <Kbd>10u</Kbd>{" "}
            is 10 µA
          </li>
          <li>
            Resistance: <Kbd>1k</Kbd> is 1 kΩ, <Kbd>2M</Kbd> is 2 MΩ
          </li>
          <li>
            Power: <Kbd>10m</Kbd> is 10 mW
          </li>
        </ul>
      </div>

      <div className="space-y-4">
        {FIELDS.map(({ name, label, placeholder }) =>
          calculationMode === name ? null : (
            <Field
              key={name}
              label={label}
              hint={
                shouldDisableField(name) ? (
                  "Two values are enough. Clear one of them to use this field."
                ) : warnings[name] ? (
                  <span className="text-warn">{warnings[name]}</span>
                ) : undefined
              }
            >
              {/* type="text" keeps SI-suffix input (5m, 1k) working;
                  validation handles the format. inputMode hints mobile
                  keyboards. */}
              <Tooltip block text={getTooltip(name)}>
                <Input
                  type="text"
                  inputMode="decimal"
                  name={name}
                  value={values[name]}
                  onChange={handleInputChange}
                  placeholder={placeholder}
                  disabled={shouldDisableField(name)}
                />
              </Tooltip>
            </Field>
          ),
        )}
      </div>

      <div>
        <div className="flex gap-3">
          <Button
            type="submit"
            variant="primary"
            className="flex-1"
            disabled={filledFieldsCount !== 2}
          >
            Calculate {modeLabel.toLowerCase()}
          </Button>
          <Button onClick={onClear}>Clear all</Button>
        </div>
        <p role="status" className="mt-2 font-mono text-xs text-ink-faint">
          {filledFieldsCount < 2
            ? `Enter ${2 - filledFieldsCount} more ${filledFieldsCount === 1 ? "value" : "values"}.`
            : filledFieldsCount > 2
              ? "Clear a value: only two are needed."
              : "Ready to calculate."}
        </p>
      </div>
    </form>
  );
};

export default OhmsLawForm;

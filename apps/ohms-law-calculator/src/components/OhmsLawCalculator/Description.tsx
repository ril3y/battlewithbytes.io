"use client";

import React from "react";
import { Badge, Panel } from "@battlewithbytes/ui";
import type { OhmsLawResults } from "@/types/tools";
// Import only the necessary utility
import { formatValueWithSuffix } from "@battlewithbytes/utils/inputUtils";

interface DescriptionProps {
  results: OhmsLawResults;
}

const Description: React.FC<DescriptionProps> = ({ results }) => {
  // Nothing to show until something has been calculated.
  if (!results.calculatedProperty) return null;

  // --- Consistent Value Formatting ---
  // Parse the string results back to numbers for reliable formatting
  // Add fallback ('NaN') in case results somehow contain invalid strings
  const voltageNumeric = parseFloat(results.voltage || "NaN");
  const currentNumeric = parseFloat(results.current || "NaN");
  const resistanceNumeric = parseFloat(results.resistance || "NaN");
  const powerNumeric = parseFloat(results.power || "NaN");

  // Format Voltage, Resistance, Power using the utility
  const voltageDisplay = isNaN(voltageNumeric)
    ? "Invalid"
    : formatValueWithSuffix(voltageNumeric, "V");
  const resistanceDisplay = isNaN(resistanceNumeric)
    ? "Invalid"
    : formatValueWithSuffix(resistanceNumeric, "Ω");
  const powerDisplay = isNaN(powerNumeric)
    ? "Invalid"
    : formatValueWithSuffix(powerNumeric, "W");

  // Format Current based on the displayCurrentInMilliamps flag
  let currentDisplay: string;
  if (isNaN(currentNumeric)) {
    currentDisplay = "Invalid"; // Handle potential NaN result
  } else if (results.displayCurrentInMilliamps) {
    // Format as mA
    currentDisplay = `${(currentNumeric * 1000).toFixed(3)}mA`;
  } else {
    // Format as A using the utility function
    currentDisplay = formatValueWithSuffix(currentNumeric, "A");
  }
  // --- End of Consistent Value Formatting ---

  // Helper function to determine if a value was calculated
  const isCalculated = (property: string) =>
    results.calculatedProperty === property;

  // Helper function to render a value with appropriate styling
  const renderValue = (label: string, value: string, property: string) => {
    const calculated = isCalculated(property);
    return (
      <div>
        <div className="mb-1 text-xs text-ink-muted">{label}</div>
        <div
          className={`flex h-11 items-center gap-2 rounded-control border px-3 font-mono text-lg ${
            calculated
              ? "border-accent/50 bg-accent/10 text-accent"
              : "border-line bg-surface-2 text-ink"
          }`}
        >
          <span className="tabular">{value}</span>
          {calculated && <Badge tone="accent">Calculated</Badge>}
        </div>
      </div>
    );
  };

  const formula = (property: string) =>
    results.calculatedProperty === property ? "text-accent" : undefined;

  // Main component structure
  return (
    <Panel title="Results" bodyClassName="p-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {renderValue("Voltage", voltageDisplay, "voltage")}
        {renderValue("Current", currentDisplay, "current")}
        {renderValue("Resistance", resistanceDisplay, "resistance")}
        {renderValue("Power", powerDisplay, "power")}
      </div>

      <h3 className="mb-2 mt-6 font-mono text-sm font-semibold text-ink">
        How it was worked out
      </h3>
      <div className="rounded-control border border-line bg-surface-2 p-4 font-mono text-sm text-ink-muted">
        <p className="text-ink">{results.description}</p>
        <ul className="mt-4 list-disc space-y-1 border-t border-line pl-5 pt-4">
          <li className={formula("voltage")}>
            V = I × R | V = P / I | V = √(P × R)
          </li>
          <li className={formula("current")}>
            I = V ÷ R | I = P / V | I = √(P / R)
          </li>
          <li className={formula("resistance")}>
            R = V ÷ I | R = V² / P | R = P / I²
          </li>
          <li className={formula("power")}>
            P = V × I | P = V² / R | P = I² × R
          </li>
        </ul>
      </div>
    </Panel>
  );
};

export default Description;

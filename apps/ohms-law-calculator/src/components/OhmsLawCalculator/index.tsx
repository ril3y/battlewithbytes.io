"use client";

import React, { useState, useCallback } from "react";
import { Panel } from "@battlewithbytes/ui";
import OhmsLawDiagram from "./OhmsLawDiagram";
import OhmsLawForm from "./OhmsLawForm";
import Description from "./Description";
import { calculateOhmsLaw } from "./ohmsLawUtils";
import type { OhmsLawValues, OhmsLawResults } from "@/types/tools";

export default function OhmsLawCalculator() {
  const [values, setValues] = useState<OhmsLawValues>({
    voltage: "",
    current: "",
    resistance: "",
    power: "",
  });

  const [results, setResults] = useState<OhmsLawResults>({
    voltage: "",
    current: "",
    resistance: "",
    power: "",
    calculatedProperty: null,
    description: "",
    displayCurrentInMilliamps: undefined,
  });

  const handleValueChange = useCallback((name: string, value: string) => {
    setValues((prev) => ({
      ...prev,
      [name]: value,
    }));
  }, []);

  const handleCalculate = useCallback(
    (calculationMode: "voltage" | "current" | "resistance" | "power") => {
      const result = calculateOhmsLaw(values, calculationMode);
      setResults(result);
    },
    [values],
  );

  const handleClear = useCallback(() => {
    setValues({
      voltage: "",
      current: "",
      resistance: "",
      power: "",
    });

    setResults({
      voltage: "",
      current: "",
      resistance: "",
      power: "",
      calculatedProperty: null,
      description: "",
      displayCurrentInMilliamps: undefined,
    });
  }, []);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <OhmsLawDiagram
          values={values}
          calculatedProperty={results.calculatedProperty}
        />
        <Panel title="Calculate" bodyClassName="p-5">
          <OhmsLawForm
            values={values}
            onValueChange={handleValueChange}
            onCalculate={handleCalculate}
            onClear={handleClear}
          />
        </Panel>
      </div>
      {results.calculatedProperty && <Description results={results} />}
    </div>
  );
}

"use client";

import React, { useState } from "react";
import { Badge, Button, Panel } from "@battlewithbytes/ui";

interface DescriptionProps {
  description: string;
  conducting: boolean | null;
  voltageAcrossLoad: string;
  powerDissipated: string;
  currentThroughLoad: string;
  vgs: string;
  id: string;
  vd: string;
  mosfetDetails: {
    rds_on?: string;
    vgs_th?: string;
    type?: string;
    [key: string]: string | undefined;
  } | null;
  mosfetType: string;
  loadResistance: number | null;
}

export default function Description({
  description,
  conducting,
  voltageAcrossLoad,
  powerDissipated,
  currentThroughLoad,
  vgs,
  id,
  vd,
  mosfetDetails,
  mosfetType,
  loadResistance,
}: DescriptionProps) {
  const [showMath, setShowMath] = useState(false);

  // Don't render anything if there's no description or description is empty
  if (!description || description.trim() === "") {
    return null;
  }

  // Generate the mathematical calculations explanation
  const generateMathExplanation = () => {
    if (!conducting && conducting !== false) return null;

    const vgsNum = parseFloat(vgs);
    const idNum = parseFloat(id);
    const vdNum = parseFloat(vd);
    const voltageAcrossLoadNum = parseFloat(voltageAcrossLoad);
    // These variables are declared but not used in the component
    // const currentThroughLoadNum = parseFloat(currentThroughLoad);
    // const powerDissipatedNum = parseFloat(powerDissipated);

    // This calculation is not used in the component
    // const recalculatedPower = idNum * idNum * parseFloat(mosfetDetails?.rds_on || '0');

    return (
      <div className="mt-4 rounded-control border border-line bg-surface-2 p-4 font-mono text-sm">
        <div className="mb-3">
          <div className="text-ink-muted">Gate-Source Voltage (Vgs):</div>
          <div className="text-ink">Vgs = Vg - Vs = {vgsNum.toFixed(2)} V</div>
        </div>

        {conducting ? (
          <>
            <div className="mb-3">
              <div className="text-ink-muted">
                Current through circuit (Id):
              </div>
              {mosfetType === "n-channel" ? (
                <div className="text-ink">
                  Id = Vcc / (Rds_on + {loadResistance?.toFixed(2) ?? "?"}) ={" "}
                  {idNum.toFixed(4)} A
                </div>
              ) : (
                <div className="text-ink">
                  Id = Vs / (Rds_on + {loadResistance?.toFixed(2) ?? "?"}) ={" "}
                  {idNum.toFixed(4)} A
                </div>
              )}
            </div>

            <div className="mb-3">
              <div className="text-ink-muted">Voltage across load:</div>
              <div className="text-ink">
                Vload = Id × Rload ({loadResistance?.toFixed(2) ?? "?"}) ={" "}
                {voltageAcrossLoadNum.toFixed(4)} V
              </div>
            </div>

            <div className="mb-3">
              <div className="text-ink-muted">Voltage at drain (Vd):</div>
              {/* Conditional Vd formula based on type */}
              {mosfetType === "n-channel" ? (
                <div className="text-ink">
                  Vd (N-Ch) = Vcc - Vload = {vdNum.toFixed(4)} V
                </div>
              ) : (
                <div className="text-ink">
                  Vd = Vload = {vdNum.toFixed(4)} V
                </div>
                // Alternate display: Vd = Vs - (Id * Rds_on) = {vdNum.toFixed(4)} V
              )}
            </div>

            <div className="mb-3">
              <div className="text-ink-muted">Power dissipated by MOSFET:</div>
              <div className="text-ink">
                P = Id² × Rds_on (
                {parseFloat(mosfetDetails?.rds_on || "0").toFixed(2)}Ω) = (
                {idNum.toFixed(4)} A)² × Rds_on ={" "}
                {(
                  idNum *
                  idNum *
                  parseFloat(mosfetDetails?.rds_on || "0")
                ).toFixed(6)}{" "}
                W
                {idNum * idNum * parseFloat(mosfetDetails?.rds_on || "0") <
                  0.001 &&
                  ` (${(idNum * idNum * parseFloat(mosfetDetails?.rds_on || "0") * 1000).toFixed(2)} mW)`}
              </div>
            </div>
          </>
        ) : (
          <div className="mb-3">
            <div className="text-ink-muted">
              Since Vgs {vgsNum < 0 ? ">" : "<"} Vth, the MOSFET is in cutoff
              mode:
            </div>
            <div className="text-ink">Id = 0 A</div>
            <div className="text-ink">Vload = 0 V</div>
            <div className="text-ink">Power dissipated = 0 W</div>
          </div>
        )}
      </div>
    );
  };

  const results: Array<[string, string]> = [
    ["Gate-source voltage (Vgs)", vgs && `${vgs} V`],
    ["Drain current (Id)", id && `${id} A`],
    ["Drain voltage (Vd)", vd && `${vd} V`],
    ["Voltage across load", voltageAcrossLoad && `${voltageAcrossLoad} V`],
    ["Current through load", currentThroughLoad && `${currentThroughLoad} A`],
    ["Power dissipated", powerDissipated],
  ];
  const shown = results.filter(([, value]) => value);

  return (
    <Panel
      title="Result"
      actions={
        conducting !== null && (
          <Badge tone={conducting ? "accent" : "danger"}>
            {conducting ? "Conducting" : "Not conducting"}
          </Badge>
        )
      }
      bodyClassName="p-5"
    >
      <p
        role="status"
        className={`whitespace-pre-wrap rounded-control border-l-2 bg-surface-2 px-4 py-3 text-sm text-ink ${
          conducting === null
            ? "border-line-strong"
            : conducting
              ? "border-accent"
              : "border-danger"
        }`}
      >
        {description}
      </p>

      {shown.length > 0 && (
        <>
          <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
            {shown.map(([label, value]) => (
              <div
                key={label}
                className="rounded-control border border-line bg-surface-2 px-3 py-2"
              >
                <dt className="text-xs text-ink-muted">{label}</dt>
                <dd className="tabular mt-1 font-mono text-base text-ink">
                  {value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-4">
            <Button
              size="sm"
              aria-expanded={showMath}
              onClick={() => setShowMath(!showMath)}
            >
              {showMath ? "Hide working" : "Show working"}
            </Button>
          </div>

          {showMath && generateMathExplanation()}
        </>
      )}
    </Panel>
  );
}

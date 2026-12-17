"use client";

import React from "react";

interface MosfetDiagramProps {
  mosfetType: string;
  inputValues: {
    vg: string;
    vcc: string;
    vd: string;
    vs: string;
    loadResistance: string;
  };
}

export default function MosfetDiagram({
  mosfetType,
  inputValues,
}: MosfetDiagramProps) {
  return (
    <div>
      <div>
        {mosfetType === "n-channel" ? (
          <div className="h-72 w-full">
            <svg viewBox="0 0 300 210" className="w-full h-full">
              {/* VCC Connection */}
              <line
                x1="150"
                y1="20"
                x2="150"
                y2="50"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />

              {/* Load Resistor */}
              <path
                d="M150,50 L140,55 L160,65 L140,75 L160,85 L140,95 L160,105 L150,110"
                fill="none"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />

              {/* Resistor Value */}
              {inputValues.loadResistance && (
                <text
                  x="170"
                  y="80"
                  fill="var(--color-accent)"
                  className="text-sm font-mono"
                >
                  {inputValues.loadResistance}Ω
                </text>
              )}

              {/* VCC Label */}
              <text
                x="135"
                y="10"
                fill="var(--color-danger)"
                className="text-sm font-mono"
              >
                {inputValues.vcc ? `${inputValues.vcc}V` : "VCC"}
              </text>

              {/* N-Channel Enhancement MOSFET Symbol (Wikipedia style) */}
              {/* Drain Connection */}
              <line
                x1="150"
                y1="110"
                x2="150"
                y2="125"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />

              {/* Source Connection */}
              <line
                x1="150"
                y1="175"
                x2="150"
                y2="190"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />

              {/* Gate Connection */}
              <line
                x1="100"
                y1="150"
                x2="130"
                y2="150"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />

              {/* Channel Line */}
              <line
                x1="150"
                y1="125"
                x2="150"
                y2="175"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />

              {/* Gate */}
              <line
                x1="130"
                y1="135"
                x2="130"
                y2="165"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />

              {/* Gate Insulation Gap */}
              <line
                x1="130"
                y1="150"
                x2="140"
                y2="150"
                stroke="transparent"
                strokeWidth="2"
              />

              {/* Substrate/Body */}
              <line
                x1="140"
                y1="135"
                x2="140"
                y2="165"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />

              {/* Substrate Connection */}
              <line
                x1="140"
                y1="150"
                x2="145"
                y2="150"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />

              {/* Three parallel lines representing the channel */}
              <line
                x1="140"
                y1="135"
                x2="150"
                y2="135"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />
              <line
                x1="140"
                y1="150"
                x2="150"
                y2="150"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />
              <line
                x1="140"
                y1="165"
                x2="150"
                y2="165"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />

              {/* Arrow indicating N-Channel (pointing inward) */}
              <polygon
                points="145,155 150,150 145,145"
                fill="var(--color-accent)"
                stroke="var(--color-accent)"
                strokeWidth="1"
              />

              {/* Ground Symbol */}
              <line
                x1="150"
                y1="190"
                x2="150"
                y2="195"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />
              <line
                x1="140"
                y1="195"
                x2="160"
                y2="195"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />
              <line
                x1="143"
                y1="200"
                x2="157"
                y2="200"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />
              <line
                x1="146"
                y1="205"
                x2="154"
                y2="205"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />

              {/* Gate Label */}
              <text
                x="80"
                y="150"
                fill="var(--color-accent)"
                className="text-sm font-mono"
                textAnchor="end"
              >
                G {inputValues.vg ? `(${inputValues.vg}V)` : ""}
              </text>

              {/* Drain Label */}
              <text
                x="170"
                y="125"
                fill="var(--color-ink)"
                className="text-sm font-mono"
                textAnchor="start"
              >
                D {inputValues.vd ? `(${inputValues.vd}V)` : ""}
              </text>

              {/* Source Label */}
              <text
                x="170"
                y="175"
                fill="var(--color-warn)"
                className="text-sm font-mono"
                textAnchor="start"
              >
                S {inputValues.vs ? `(${inputValues.vs}V)` : "(0V)"}
              </text>
            </svg>
          </div>
        ) : (
          <div className="h-72 w-full">
            <svg viewBox="0 0 300 200" className="w-full h-full">
              {/* VCC Connection */}
              <line
                x1="150"
                y1="20"
                x2="150"
                y2="25"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />

              {/* P-Channel Enhancement MOSFET Symbol (Wikipedia style) */}
              {/* Source Connection */}
              <line
                x1="150"
                y1="25"
                x2="150"
                y2="40"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />

              {/* Drain Connection */}
              <line
                x1="150"
                y1="90"
                x2="150"
                y2="110"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />

              {/* Gate Connection */}
              <line
                x1="100"
                y1="65"
                x2="130"
                y2="65"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />

              {/* Channel Line */}
              <line
                x1="150"
                y1="40"
                x2="150"
                y2="90"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />

              {/* Gate */}
              <line
                x1="130"
                y1="50"
                x2="130"
                y2="80"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />

              {/* Gate Insulation Gap */}
              <line
                x1="130"
                y1="65"
                x2="140"
                y2="65"
                stroke="transparent"
                strokeWidth="2"
              />

              {/* Substrate/Body */}
              <line
                x1="140"
                y1="50"
                x2="140"
                y2="80"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />

              {/* Substrate Connection */}
              <line
                x1="140"
                y1="65"
                x2="145"
                y2="65"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />

              {/* Three parallel lines representing the channel */}
              <line
                x1="140"
                y1="50"
                x2="150"
                y2="50"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />
              <line
                x1="140"
                y1="65"
                x2="150"
                y2="65"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />
              <line
                x1="140"
                y1="80"
                x2="150"
                y2="80"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />

              {/* Arrow indicating P-Channel (pointing outward) */}
              <polygon
                points="145,55 140,65 145,75"
                fill="var(--color-accent)"
                stroke="var(--color-accent)"
                strokeWidth="1"
              />

              {/* VCC Label */}
              <text
                x="135"
                y="10"
                fill="var(--color-danger)"
                className="text-sm font-mono"
              >
                {inputValues.vcc ? `${inputValues.vcc}V` : "VCC"}
              </text>

              {/* Load Resistor */}
              <path
                d="M150,110 L140,115 L160,125 L140,135 L160,145 L140,155 L160,165 L150,170"
                fill="none"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />

              {/* Resistor Value */}
              {inputValues.loadResistance && (
                <text
                  x="170"
                  y="140"
                  fill="var(--color-accent)"
                  className="text-sm font-mono"
                >
                  {inputValues.loadResistance}Ω
                </text>
              )}

              {/* Ground Symbol */}
              <line
                x1="150"
                y1="170"
                x2="150"
                y2="180"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />
              <line
                x1="140"
                y1="180"
                x2="160"
                y2="180"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />
              <line
                x1="143"
                y1="185"
                x2="157"
                y2="185"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />
              <line
                x1="146"
                y1="190"
                x2="154"
                y2="190"
                stroke="var(--color-accent)"
                strokeWidth="2"
              />

              {/* Gate Label */}
              <text
                x="80"
                y="65"
                fill="var(--color-accent)"
                className="text-sm font-mono"
                textAnchor="end"
              >
                G {inputValues.vg ? `(${inputValues.vg}V)` : ""}
              </text>

              {/* Source Label */}
              <text
                x="170"
                y="40"
                fill="var(--color-warn)"
                className="text-sm font-mono"
                textAnchor="start"
              >
                S {inputValues.vs ? `(${inputValues.vs}V)` : ""}
              </text>

              {/* Drain Label */}
              <text
                x="170"
                y="90"
                fill="var(--color-ink)"
                className="text-sm font-mono"
                textAnchor="start"
              >
                D {inputValues.vd ? `(${inputValues.vd}V)` : ""}
              </text>
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}

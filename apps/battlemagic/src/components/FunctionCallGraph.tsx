"use client";

/**
 * FunctionCallGraph Component
 *
 * Visualizes function call relationships with argument annotations.
 * Shows a directed graph where:
 * - Nodes are functions
 * - Edges are function calls
 * - Edge labels show argument values at each call site
 *
 * Features:
 * - Interactive graph visualization
 * - Click edges to see argument details
 * - Filter by function name
 * - Zoom and pan controls
 */

import React, { useMemo, useState } from "react";
import { Button, Input } from "@battlewithbytes/ui";
import { useAnalysis, type FunctionInfo } from "../lib/context/AnalysisContext";

interface CallEdge {
  from: number;
  to: number;
  fromName: string;
  toName: string;
  callAddress: number;
  argAnnotation?: NonNullable<FunctionInfo["arg_annotations"]>[number];
}

interface FunctionCallGraphProps {
  focusFunction?: number; // Optional function address to focus on
  maxDepth?: number; // Maximum depth of call tree to display
  onFunctionClick?: (address: number) => void;
}

export function FunctionCallGraph({
  focusFunction,
  maxDepth = 3,
  onFunctionClick,
}: FunctionCallGraphProps) {
  const { functions } = useAnalysis();
  const [selectedEdge, setSelectedEdge] = useState<CallEdge | null>(null);
  const [filterText, setFilterText] = useState("");

  // Build call graph edges with argument annotations
  const callEdges = useMemo(() => {
    const edges: CallEdge[] = [];

    for (const func of functions.values()) {
      // Skip if we're filtering and this function doesn't match
      if (
        filterText &&
        !func.name.toLowerCase().includes(filterText.toLowerCase())
      ) {
        continue;
      }

      // For each callee, create an edge
      for (const calleeAddr of func.callees) {
        const calleeFunc = functions.get(calleeAddr);
        if (!calleeFunc) continue;

        // Find the call address by looking at arg_annotations
        let argAnnotation: CallEdge["argAnnotation"] = undefined;
        let callAddress = 0;

        if (func.arg_annotations) {
          const annotation = func.arg_annotations.find(
            (ann) => ann.function_target === calleeAddr,
          );
          if (annotation) {
            argAnnotation = annotation;
            callAddress = annotation.call_address;
          }
        }

        edges.push({
          from: func.address,
          to: calleeAddr,
          fromName: func.name,
          toName: calleeFunc.name,
          callAddress,
          argAnnotation,
        });
      }
    }

    return edges;
  }, [functions, filterText]);

  // Filter edges based on focus function and max depth
  const visibleEdges = useMemo(() => {
    if (!focusFunction) return callEdges;

    // BFS to find all functions within maxDepth
    const visited = new Set<number>();
    const queue: Array<{ addr: number; depth: number }> = [
      { addr: focusFunction, depth: 0 },
    ];
    visited.add(focusFunction);

    while (queue.length > 0) {
      const { addr, depth } = queue.shift()!;

      if (depth >= maxDepth) continue;

      // Add callees
      const func = functions.get(addr);
      if (func) {
        for (const callee of func.callees) {
          if (!visited.has(callee)) {
            visited.add(callee);
            queue.push({ addr: callee, depth: depth + 1 });
          }
        }

        // Add callers
        for (const caller of func.callers) {
          if (!visited.has(caller)) {
            visited.add(caller);
            queue.push({ addr: caller, depth: depth + 1 });
          }
        }
      }
    }

    // Filter edges to only include visited functions
    return callEdges.filter(
      (edge) => visited.has(edge.from) && visited.has(edge.to),
    );
  }, [callEdges, focusFunction, maxDepth, functions]);

  // Get unique functions from visible edges
  const visibleFunctions = useMemo(() => {
    const funcSet = new Set<number>();
    visibleEdges.forEach((edge) => {
      funcSet.add(edge.from);
      funcSet.add(edge.to);
    });
    return Array.from(funcSet)
      .map((addr) => functions.get(addr)!)
      .filter(Boolean);
  }, [visibleEdges, functions]);

  if (functions.size === 0) {
    return (
      <div className="flex items-center justify-center h-full text-ink-faint">
        <div className="text-center">
          <div className="text-lg mb-2">No Analysis Data</div>
          <div className="text-sm">
            Run firmware analysis to see function call graph
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-ground text-ink">
      {/* Header */}
      <div className="p-3 bg-surface border-b border-line">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-bold text-ink">Function Call Graph</h2>
          <Input
            controlSize="sm"
            type="text"
            aria-label="Filter functions"
            placeholder="Filter functions..."
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            className="w-56"
          />
          <div className="ml-auto text-xs text-ink-faint">
            {visibleFunctions.length} functions, {visibleEdges.length} calls
          </div>
        </div>
      </div>

      {/* Graph visualization area */}
      <div className="flex-1 overflow-auto p-4">
        <div className="space-y-4">
          {/* Simple list view for now - can be replaced with actual graph rendering */}
          {visibleFunctions.length === 0 ? (
            <div className="text-center text-ink-faint mt-8">
              No functions match filter
            </div>
          ) : (
            visibleFunctions.map((func) => {
              const outgoingCalls = visibleEdges.filter(
                (e) => e.from === func.address,
              );
              const incomingCalls = visibleEdges.filter(
                (e) => e.to === func.address,
              );

              return (
                <div
                  key={func.address}
                  className="bg-surface border border-line rounded-lg p-3 hover:border-accent transition-colors"
                >
                  <div
                    className="font-mono text-sm font-bold text-info mb-2 cursor-pointer hover:text-ink"
                    onClick={() => onFunctionClick?.(func.address)}
                  >
                    {func.name}
                    <span className="text-ink-faint ml-2 text-xs">
                      @ 0x{func.address.toString(16).toUpperCase()}
                    </span>
                  </div>

                  {/* Incoming calls */}
                  {incomingCalls.length > 0 && (
                    <div className="mb-2">
                      <div className="text-xs text-ink-faint mb-1">
                        Called by:
                      </div>
                      <div className="ml-2 space-y-1">
                        {incomingCalls.map((edge, idx) => (
                          <div
                            key={idx}
                            className="text-xs text-ink-muted hover:text-ink cursor-pointer"
                            onClick={() => setSelectedEdge(edge)}
                          >
                            ← {edge.fromName}
                            {edge.argAnnotation && (
                              <span className="ml-2 text-accent">
                                ({edge.argAnnotation.args.length} args)
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Outgoing calls */}
                  {outgoingCalls.length > 0 && (
                    <div>
                      <div className="text-xs text-ink-faint mb-1">Calls:</div>
                      <div className="ml-2 space-y-1">
                        {outgoingCalls.map((edge, idx) => (
                          <div
                            key={idx}
                            className="text-xs hover:bg-surface-2 rounded px-1 cursor-pointer"
                            onClick={() => setSelectedEdge(edge)}
                          >
                            <span className="text-ink-muted">→ </span>
                            <span className="text-info">{edge.toName}</span>
                            {edge.argAnnotation && (
                              <div className="ml-4 mt-1 text-ink-faint">
                                {edge.argAnnotation.args.map(
                                  ([argNum, location]) => (
                                    <div key={argNum}>
                                      <span className="text-ink font-mono">
                                        r{argNum}
                                      </span>
                                      <span> = </span>
                                      <span className="text-info">
                                        {location}
                                      </span>
                                    </div>
                                  ),
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Selected edge details panel */}
      {selectedEdge && (
        <div className="border-t border-line bg-surface p-3">
          <div className="flex items-start justify-between mb-2">
            <div className="text-sm font-bold text-ink">Call Details</div>
            <Button
              variant="ghost"
              size="xs"
              onClick={() => setSelectedEdge(null)}
            >
              Close
            </Button>
          </div>

          <div className="space-y-2 text-xs">
            <div>
              <span className="text-ink-faint">From:</span>{" "}
              <span className="text-info font-mono">
                {selectedEdge.fromName}
              </span>
            </div>
            <div>
              <span className="text-ink-faint">To:</span>{" "}
              <span className="text-info font-mono">{selectedEdge.toName}</span>
            </div>
            {selectedEdge.callAddress > 0 && (
              <div>
                <span className="text-ink-faint">Call Address:</span>{" "}
                <span className="text-warn font-mono">
                  0x{selectedEdge.callAddress.toString(16).toUpperCase()}
                </span>
              </div>
            )}

            {selectedEdge.argAnnotation && (
              <div>
                <div className="text-ink-faint mb-1">Arguments:</div>
                <div className="ml-2 space-y-1 bg-ground rounded p-2 font-mono">
                  {selectedEdge.argAnnotation.args.map(([argNum, location]) => (
                    <div key={argNum}>
                      <span className="text-ink font-bold">r{argNum}</span>
                      <span className="text-ink-faint"> = </span>
                      <span className="text-info">{location}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

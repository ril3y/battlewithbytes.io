"use client";

/**
 * The analysis panel's view of the WASM analyzer.
 *
 * This used to inject a script tag that imported the analyzer from another
 * app's folder (/tools/battleforge/wasm/), which is not deployed there. It now
 * shares the one loader in wasmAnalyzer.ts, so the module is fetched once.
 */
import { loadWasmAnalyzer as loadShared } from "./wasmAnalyzer";

export interface WasmAnalyzerModule {
  ArmAnalyzer: new (baseAddress: number) => {
    analyze_from_disasm(instructions: unknown): unknown;
    get_xrefs_to(address: number): unknown[];
    get_xrefs_from(address: number): unknown[];
    xref_count(): number;
    is_analyzed(): boolean;
    reset(): void;
  };
}

let loaded: WasmAnalyzerModule | null = null;

export async function loadWasmAnalyzer(): Promise<WasmAnalyzerModule> {
  if (!loaded) {
    const shared = await loadShared();
    loaded = {
      ArmAnalyzer:
        shared.ArmAnalyzer as unknown as WasmAnalyzerModule["ArmAnalyzer"],
    };
  }
  return loaded;
}

/**
 * Check if WASM analyzer is loaded
 */
export function isWasmAnalyzerLoaded(): boolean {
  return loaded !== null;
}

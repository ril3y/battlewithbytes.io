"use client";

import { useState } from "react";
import { Button, buttonClasses } from "@battlewithbytes/ui";
import { useWasmModule } from "../hooks/useWasmModule";
import { loadBattleMagicCore, isWasmSupported } from "../lib/wasm-loader";
import { WasmErrorBoundary } from "../components/WasmErrorBoundary";

/**
 * WASM instruction interface
 */
interface WasmInstruction {
  address?: number;
  text?: string;
  bytes?: Uint8Array | number[];
  mnemonic?: string;
  operands?: string;
}

export default function BattleMagicTestPage() {
  const [output, setOutput] = useState<string[]>([]);
  const [elfFile, setElfFile] = useState<File | null>(null);
  const [mode, setMode] = useState<"thumb" | "arm">("arm");
  const wasm = useWasmModule(loadBattleMagicCore, {
    preload: true, // Auto-load WASM on page load
    debug: true,
  });

  const addOutput = (line: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setOutput((prev) => [...prev, `[${timestamp}] ${line}`]);
  };

  // Note: the module loads itself (preload: true above) and "Retry Load" calls
  // wasm.reload, so the old manual Load WASM / Test Version / Test Disassembler
  // handlers had no buttons left to hang off and have been removed.

  const handleClear = () => {
    setOutput([]);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setElfFile(file);
      addOutput(
        `Selected file: ${file.name} (${(file.size / 1024).toFixed(2)} KB)`,
      );
    }
  };

  const detectMode = (bytes: Uint8Array): "arm" | "thumb" => {
    // Check ELF header for ARM architecture flags
    // ELF magic number check
    if (
      bytes.length < 52 ||
      bytes[0] !== 0x7f ||
      bytes[1] !== 0x45 ||
      bytes[2] !== 0x4c ||
      bytes[3] !== 0x46
    ) {
      addOutput("⚠ Not a valid ELF file, defaulting to ARM mode");
      return "arm";
    }

    // Mode is decided from the entry point, not e_flags (offset 0x24), so the
    // EABI version flags are not read here.
    // Check for Thumb entry point bit (bit 0 of entry point address at offset 0x18)
    const entryPoint = new DataView(bytes.buffer, bytes.byteOffset).getUint32(
      0x18,
      true,
    );
    const isThumb = (entryPoint & 0x1) === 1;

    if (isThumb) {
      addOutput("📍 Auto-detected: Thumb mode (entry point has LSB set)");
      return "thumb";
    } else {
      addOutput("📍 Auto-detected: ARM mode");
      return "arm";
    }
  };

  const handleDisassembleELF = async () => {
    if (!wasm.module) {
      addOutput("ERROR: WASM not loaded");
      return;
    }

    if (!elfFile) {
      addOutput("ERROR: No ELF file selected");
      return;
    }

    try {
      addOutput(`Reading ELF file: ${elfFile.name}`);
      const arrayBuffer = await elfFile.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);

      addOutput(`File size: ${bytes.length} bytes`);

      // Auto-detect mode from ELF headers
      const detectedMode = detectMode(bytes);
      const useMode = detectedMode;

      // For now, try to disassemble the first part
      const disasm = new wasm.module.Disassembler(0x08000000);

      // Skip ELF header (typically first 52 bytes for 32-bit ARM)
      const codeStart = 0x1000; // Common offset for .text section
      if (bytes.length <= codeStart) {
        addOutput("ERROR: File too small or invalid ELF format");
        return;
      }

      const codeBytes = bytes.slice(
        codeStart,
        Math.min(codeStart + 512, bytes.length),
      );
      addOutput(
        `Disassembling ${codeBytes.length} bytes from offset 0x${codeStart.toString(16)} in ${useMode.toUpperCase()} mode...`,
      );

      const instructions =
        useMode === "thumb"
          ? disasm.disassemble_thumb(codeBytes, 50)
          : disasm.disassemble_arm(codeBytes, 50);

      addOutput(`✓ Disassembled ${instructions.length} instructions`);
      addOutput("");

      instructions.forEach((instr: WasmInstruction, idx: number) => {
        try {
          const addr =
            instr.address?.toString(16).padStart(8, "0") || "????????";

          // The instruction is serialized, so we access the text field directly
          // and parse mnemonic/operands from it
          const text = instr.text || "???";
          const firstSpace = text.indexOf(" ");
          const mnemonic =
            firstSpace >= 0 ? text.substring(0, firstSpace) : text;
          const operands =
            firstSpace >= 0 ? text.substring(firstSpace + 1).trim() : "";

          // Get bytes array (serialized as regular array, not Uint8Array)
          const bytesArray = Array.isArray(instr.bytes) ? instr.bytes : [];
          const bytes_hex = bytesArray
            .map((b: number) => b.toString(16).padStart(2, "0"))
            .join(" ");

          addOutput(
            `  0x${addr}:  ${bytes_hex.padEnd(12)}  ${mnemonic} ${operands}`,
          );
        } catch (innerErr: unknown) {
          const errMsg =
            innerErr instanceof Error ? innerErr.message : String(innerErr);
          addOutput(`  [Error formatting instruction ${idx}: ${errMsg}]`);
          console.error("Instruction format error:", innerErr, instr);
        }
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      addOutput(`ERROR: ${errMsg}`);
      console.error("Full error:", err);
    }
  };

  const wasmSupported = isWasmSupported();

  return (
    <WasmErrorBoundary>
      <div className="min-h-screen bg-ground text-ink py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <h1 className="text-4xl font-bold font-mono mb-2">
              <span className="text-violet">&lt;</span> BattleMagic WASM Test{" "}
              <span className="text-violet">/&gt;</span>
            </h1>
            <p className="text-ink-muted">
              Testing Rust/WASM integration with proof-of-concept ARM
              disassembler
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-surface border border-line rounded-panel p-4">
              <div className="text-sm text-ink-faint mb-1">WASM Support</div>
              <div
                className={`font-mono text-lg ${wasmSupported ? "text-accent" : "text-danger"}`}
              >
                {wasmSupported ? "Supported" : "Not supported"}
              </div>
            </div>

            <div className="bg-surface border border-line rounded-panel p-4">
              <div className="text-sm text-ink-faint mb-1">Module Status</div>
              <div
                className={`font-mono text-lg ${
                  wasm.isInitialized
                    ? "text-accent"
                    : wasm.isLoading
                      ? "text-warn"
                      : wasm.error
                        ? "text-danger"
                        : "text-ink-muted"
                }`}
              >
                {wasm.isInitialized
                  ? "Ready"
                  : wasm.isLoading
                    ? "Loading..."
                    : wasm.error
                      ? "Error"
                      : "Not loaded"}
              </div>
            </div>

            <div className="bg-surface border border-line rounded-panel p-4">
              <div className="text-sm text-ink-faint mb-1">Progress</div>
              <div className="font-mono text-lg text-violet">
                {wasm.progress}%
              </div>
            </div>
          </div>

          <div className="bg-surface border border-line rounded-panel p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">ELF File Disassembly</h2>

            <div className="mb-4">
              <div className="mb-2 text-xs font-medium text-ink-muted">
                Instruction set mode
              </div>
              <div className="flex gap-3">
                <Button
                  aria-pressed={mode === "arm"}
                  onClick={() => setMode("arm")}
                >
                  ARM (32-bit)
                </Button>
                <Button
                  aria-pressed={mode === "thumb"}
                  onClick={() => setMode("thumb")}
                >
                  Thumb (16/32-bit)
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className={buttonClasses({ variant: "secondary" })}>
                Choose ELF file
                <input
                  type="file"
                  accept=".elf,.bin"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              {elfFile && (
                <span className="font-mono text-sm text-ink-muted">
                  {elfFile.name}
                </span>
              )}

              <Button
                variant="primary"
                onClick={handleDisassembleELF}
                disabled={!wasm.isInitialized || !elfFile}
                title={
                  !wasm.isInitialized
                    ? "WASM still loading..."
                    : !elfFile
                      ? "Choose a file first"
                      : "Click to disassemble"
                }
              >
                Disassemble ELF
                {!wasm.isInitialized && " (Loading...)"}
              </Button>

              <Button onClick={handleClear}>Clear output</Button>

              {wasm.error && (
                <Button variant="danger" onClick={wasm.reload}>
                  Retry load
                </Button>
              )}
            </div>
            <p className="text-sm text-ink-faint mt-2">
              Upload an ARM ELF binary to disassemble. Select ARM mode for
              32-bit instructions or Thumb mode for 16/32-bit mixed
              instructions.
            </p>
          </div>

          {wasm.error && (
            <div className="bg-surface border border-danger/40 rounded-panel p-4 mb-6">
              <div className="font-semibold text-danger mb-2">
                Error Loading WASM
              </div>
              <div className="text-danger text-sm font-mono">
                {wasm.error.message}
              </div>
            </div>
          )}

          <div className="bg-surface border border-line rounded-panel overflow-hidden">
            <div className="bg-surface-2 px-4 py-2 border-b border-line">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-danger"></div>
                <div className="w-3 h-3 rounded-full bg-warn"></div>
                <div className="w-3 h-3 rounded-full bg-accent"></div>
                <span className="ml-2 text-sm text-ink-muted">
                  Console Output
                </span>
              </div>
            </div>
            <div className="p-4 font-mono text-sm h-96 overflow-y-auto bg-ground">
              {output.length === 0 ? (
                <div className="text-ink-faint italic">
                  No output yet. Choose an ELF file and disassemble to begin...
                </div>
              ) : (
                output.map((line, idx) => (
                  <div key={idx} className="mb-1">
                    {line}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-6 bg-surface border border-info/40 rounded-panel p-4">
            <div className="text-sm text-info">
              <strong>Info:</strong> This page tests the Rust/WASM integration
              with a proof-of-concept ARM Thumb disassembler. The implementation
              on this page is simplified.
            </div>
          </div>
        </div>
      </div>
    </WasmErrorBoundary>
  );
}

"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Button } from "@battlewithbytes/ui";

interface TerminalPanelProps {
  output: Array<{
    message: string;
    type: "info" | "success" | "error" | "warning";
    timestamp?: string;
  }>;
}

export function TerminalPanel({ output }: TerminalPanelProps) {
  const outputRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [output]);

  const getTypePrefix = (type: string) => {
    switch (type) {
      case "error":
        return "[ERR]";
      case "warning":
        return "[WRN]";
      case "success":
        return "[OK]";
      default:
        return "[INF]";
    }
  };

  const handleCopy = useCallback(async () => {
    const text = output
      .map((line) => {
        const prefix = getTypePrefix(line.type);
        const timestamp = line.timestamp ? `[${line.timestamp}] ` : "";
        return `${prefix} ${timestamp}${line.message}`;
      })
      .join("\n");

    try {
      // Try modern clipboard API first
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        // Fallback for older browsers or non-secure contexts
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  }, [output]);

  // Clearing the terminal needs an `onClear` prop from the parent that owns
  // `output`; there is no local state to reset, so no handler exists yet.

  return (
    <div className="terminal-panel">
      <div className="terminal-header">
        <span className="terminal-title">Output</span>
        <div className="terminal-actions">
          <Button
            size="xs"
            variant="ghost"
            onClick={handleCopy}
            title="Copy output to clipboard"
          >
            {copied ? "Copied!" : "Copy"}
          </Button>
          <span className="terminal-count">{output.length} lines</span>
        </div>
      </div>
      <div className="terminal-output" ref={outputRef}>
        {output.map((line, index) => (
          <div key={index} className={`terminal-line ${line.type}`}>
            <span className="line-number">
              {(index + 1).toString().padStart(3, " ")}
            </span>
            <span className={`line-prefix ${line.type}`}>
              {getTypePrefix(line.type)}
            </span>
            {line.timestamp && (
              <span className="line-timestamp">[{line.timestamp}]</span>
            )}
            <span className="line-message">{line.message}</span>
          </div>
        ))}
      </div>

      <style jsx>{`
        .terminal-panel {
          height: 100%;
          display: flex;
          flex-direction: column;
          background: var(--color-ground);
          border-top: 1px solid var(--color-line);
        }

        .terminal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 8px 12px;
          background: var(--color-surface);
          border-bottom: 1px solid var(--color-line);
          flex-shrink: 0;
        }

        .terminal-title {
          font-family: var(--font-mono);
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--color-ink);
        }

        .terminal-actions {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .terminal-count {
          font-family: var(--font-mono);
          font-size: 0.75rem;
          color: var(--color-ink-faint);
        }

        .terminal-output {
          flex: 1;
          overflow-y: auto;
          overflow-x: auto;
          padding: 8px 0;
          font-family: var(--font-mono);
          font-size: 12px;
          line-height: 1.5;
        }

        .terminal-output::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }

        .terminal-output::-webkit-scrollbar-track {
          background: var(--color-surface);
        }

        .terminal-output::-webkit-scrollbar-thumb {
          background: var(--color-line-strong);
          border-radius: 4px;
        }

        .terminal-output::-webkit-scrollbar-thumb:hover {
          background: var(--color-ink-faint);
        }

        .terminal-line {
          display: flex;
          gap: 8px;
          padding: 2px 12px;
          white-space: nowrap;
        }

        .terminal-line:hover {
          background: var(--color-surface-2);
        }

        .line-number {
          color: var(--color-ink-faint);
          min-width: 3ch;
          text-align: right;
          user-select: none;
        }

        .line-prefix {
          min-width: 5ch;
          font-weight: 600;
        }

        .line-prefix.info {
          color: var(--color-info);
        }

        .line-prefix.success {
          color: var(--color-accent);
        }

        .line-prefix.error {
          color: var(--color-danger);
        }

        .line-prefix.warning {
          color: var(--color-warn);
        }

        .line-timestamp {
          color: var(--color-ink-faint);
        }

        .line-message {
          color: var(--color-ink-muted);
        }

        .terminal-line.success .line-message {
          color: var(--color-accent);
        }

        .terminal-line.error .line-message {
          color: var(--color-danger);
        }

        .terminal-line.warning .line-message {
          color: var(--color-warn);
        }

        .terminal-line.info .line-message {
          color: var(--color-ink-muted);
        }
      `}</style>
    </div>
  );
}

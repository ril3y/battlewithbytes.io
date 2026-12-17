"use client";

import type { ToolchainState } from "../lib/platform/types";

interface ToolchainStatusProps {
  state: ToolchainState;
  compact?: boolean;
}

function StatusIndicator({ stage }: { stage: string }) {
  const getColor = () => {
    switch (stage) {
      case "ready":
        return "var(--color-accent)";
      case "error":
        return "var(--color-danger)";
      case "warning":
        return "var(--color-warn)";
      case "downloading":
      case "extracting":
        return "var(--color-info)";
      default:
        return "var(--color-line-strong)";
    }
  };

  return (
    <span className="status-indicator" style={{ backgroundColor: getColor() }}>
      <style jsx>{`
        .status-indicator {
          display: inline-block;
          width: 8px;
          height: 8px;
          border-radius: 50%;
        }
      `}</style>
    </span>
  );
}

export function ToolchainStatus({
  state,
  compact = false,
}: ToolchainStatusProps) {
  const items = [
    { name: "Clang", state: state.clang, size: "~42 MB" },
    { name: "LLD", state: state.lld, size: "~33 MB" },
  ];

  // Only show headers/libs if not idle
  if (state.headers.stage !== "idle") {
    items.push({ name: "Headers", state: state.headers, size: "varies" });
  }
  if (state.libs.stage !== "idle") {
    items.push({ name: "Libs", state: state.libs, size: "varies" });
  }

  const allReady = items.every(
    (item) => item.state.stage === "ready" || item.state.stage === "warning",
  );
  const hasError = items.some((item) => item.state.stage === "error");
  const hasWarning = items.some((item) => item.state.stage === "warning");
  const isLoading = items.some(
    (item) =>
      item.state.stage === "downloading" || item.state.stage === "extracting",
  );

  if (compact) {
    return (
      <div className="toolchain-status-compact">
        <div className="status-summary">
          <StatusIndicator
            stage={
              hasError
                ? "error"
                : hasWarning
                  ? "warning"
                  : allReady
                    ? "ready"
                    : isLoading
                      ? "downloading"
                      : "idle"
            }
          />
          <span className="status-text">
            {hasError
              ? "Error"
              : hasWarning
                ? "Warning"
                : allReady
                  ? "Ready"
                  : isLoading
                    ? "Loading..."
                    : "Not loaded"}
          </span>
        </div>
        <style jsx>{`
          .toolchain-status-compact {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 4px 8px;
            background: var(--color-surface-2);
            border-radius: var(--radius-control);
          }
          .status-summary {
            display: flex;
            align-items: center;
            gap: 6px;
          }
          .status-text {
            font-size: 0.8rem;
            color: var(--color-ink-muted);
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="toolchain-status">
      <div className="status-header">
        <span className="status-title">Toolchain Status</span>
        <span
          className={`status-badge ${hasError ? "error" : hasWarning ? "warning" : allReady ? "ready" : "loading"}`}
        >
          {hasError
            ? "Error"
            : hasWarning
              ? "Warning"
              : allReady
                ? "Ready"
                : "Loading"}
        </span>
      </div>

      <div className="status-items">
        {items.map((item) => (
          <div key={item.name} className="status-item">
            <div className="item-header">
              <StatusIndicator stage={item.state.stage} />
              <span className="item-name">{item.name}</span>
              <span className="item-size">{item.size}</span>
            </div>
            {(item.state.stage === "downloading" ||
              item.state.stage === "extracting") &&
              item.state.total > 0 && (
                <div className="item-progress">
                  <div
                    className="item-progress-bar"
                    style={{
                      width: `${(item.state.current / item.state.total) * 100}%`,
                    }}
                  />
                </div>
              )}
            <div className="item-message">
              {item.state.message ||
                (item.state.stage === "ready" ? "Loaded" : "Waiting...")}
            </div>
          </div>
        ))}
      </div>

      <style jsx>{`
        .toolchain-status {
          background: var(--color-surface);
          border: 1px solid var(--color-line);
          border-radius: var(--radius-panel);
          padding: 12px;
        }

        .status-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }

        .status-title {
          font-weight: 600;
          color: var(--color-ink);
          font-size: 0.9rem;
        }

        .status-badge {
          font-size: 0.7rem;
          padding: 2px 8px;
          border-radius: 10px;
          font-weight: 500;
          text-transform: uppercase;
        }

        .status-badge.ready {
          background: var(--color-surface-2);
          color: var(--color-accent);
        }

        .status-badge.error {
          background: var(--color-surface-2);
          color: var(--color-danger);
        }

        .status-badge.loading {
          background: var(--color-surface-2);
          color: var(--color-info);
        }

        .status-badge.warning {
          background: var(--color-surface-2);
          color: var(--color-warn);
        }

        .status-items {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .status-item {
          background: var(--color-surface-2);
          border-radius: var(--radius-control);
          padding: 8px;
        }

        .item-header {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 4px;
        }

        .item-name {
          color: var(--color-ink);
          font-weight: 500;
          font-size: 0.85rem;
          flex: 1;
        }

        .item-size {
          color: var(--color-ink-faint);
          font-size: 0.75rem;
          font-family: var(--font-mono);
        }

        .item-progress {
          height: 3px;
          background: var(--color-line);
          border-radius: 2px;
          overflow: hidden;
          margin: 4px 0;
        }

        .item-progress-bar {
          height: 100%;
          background: var(--color-info);
          border-radius: 2px;
        }

        .item-message {
          color: var(--color-ink-muted);
          font-size: 0.75rem;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
      `}</style>
    </div>
  );
}

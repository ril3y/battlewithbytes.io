"use client";

import React, { Component, ErrorInfo, ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import { Button } from "@battlewithbytes/ui";
import { getWasmErrorMessage } from "../lib/wasm-loader";

interface Props {
  children: ReactNode;
  fallback?: (error: Error, reset: () => void) => ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class WasmErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("WasmErrorBoundary caught an error:", error, errorInfo);
  }

  reset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError && this.state.error) {
      if (this.props.fallback) {
        return this.props.fallback(this.state.error, this.reset);
      }

      return (
        <DefaultWasmErrorFallback error={this.state.error} reset={this.reset} />
      );
    }

    return this.props.children;
  }
}

function DefaultWasmErrorFallback({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  const message = getWasmErrorMessage(error);

  return (
    <div className="flex items-center justify-center min-h-[400px] p-8">
      <div className="max-w-md w-full bg-danger/10 border border-danger/40 rounded-panel p-6">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0">
            <TriangleAlert aria-hidden="true" className="size-6 text-danger" />
          </div>

          <div className="flex-1">
            <h3 className="text-lg font-semibold text-danger mb-2">
              Failed to load BattleMagic
            </h3>

            <p className="text-ink-muted text-sm mb-4">{message}</p>

            <details className="mb-4">
              <summary className="text-xs text-ink-faint cursor-pointer hover:text-ink-muted">
                Technical details
              </summary>
              <pre className="mt-2 text-xs text-ink-muted bg-black/30 p-2 rounded overflow-auto max-h-32">
                {error.stack || error.message}
              </pre>
            </details>

            <div className="flex gap-2">
              <Button variant="danger" onClick={reset}>
                Try again
              </Button>
              <Button onClick={() => window.location.reload()}>
                Reload page
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

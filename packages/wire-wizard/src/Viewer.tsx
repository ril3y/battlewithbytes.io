'use client';

import React, { useMemo } from 'react';
import { WireWizardProvider } from './lib/core/contexts';
import { CanvasArea } from './components/canvas/CanvasArea';
import type { DiagramData } from './lib/core/types';
import { parseDiagram } from './lib/core/validateDiagram';

export interface WireWizardViewerProps {
  /** Diagram to render. Required. */
  diagram: DiagramData;
  /** Container width. Default: '100%'. */
  width?: number | string;
  /** Container height. Default: 400. */
  height?: number | string;
  /** Pass-through className for the outer wrapper. */
  className?: string;
}

/**
 * Read-only Wire Wizard render.
 *
 * Mounts the same canvas the editor uses, but with `readOnly` enabled — the
 * SVG has `pointer-events: none` so users can't drag, select, or edit, and
 * the floating "add" button is hidden. Wheel-to-zoom on the container still
 * works for navigating large diagrams.
 *
 * Persistence is explicitly disabled (`storageKey: null`) so embedded viewers
 * don't clobber the editor's autosave key.
 */
export function WireWizardViewer({
  diagram,
  width = '100%',
  height = 400,
  className,
}: WireWizardViewerProps) {
  // Viewer input can come straight from a URL (the embed route), so check it
  // before the canvas does arithmetic on it.
  const result = useMemo(() => {
    try {
      return { diagram: parseDiagram(diagram), error: null };
    } catch (e) {
      return { diagram: null, error: e instanceof Error ? e.message : String(e) };
    }
  }, [diagram]);

  return (
    <div
      className={`wire-wizard-root${className ? ' ' + className : ''}`}
      style={{
        width,
        height,
        position: 'relative',
        overflow: 'hidden',
        background: '#1a1a1a',
        display: 'flex',
      }}
    >
      {result.diagram ? (
        <WireWizardProvider initialData={result.diagram} storageKey={null}>
          <CanvasArea readOnly />
        </WireWizardProvider>
      ) : (
        <div role="alert" style={{ padding: 16, color: '#ff6b6b', fontFamily: 'monospace' }}>
          Invalid Wire Wizard diagram: {result.error}
        </div>
      )}
    </div>
  );
}

export default WireWizardViewer;

import React from 'react';
import type { PinNumberingMode, PinoutLayout } from '../../lib/core/types';
import { defaultPinoutLayout } from '../../lib/pinout/pinoutLayout';
import { SelectInput, TextInput } from '../ui/primitives';
import { theme } from '../ui/theme';

interface LayoutControlsProps {
  pinCount: number;
  pinout?: PinoutLayout;
  onChange: (next: PinoutLayout) => void;
}

const SHAPES: { value: PinoutLayout['shape']; label: string }[] = [
  { value: 'rectangle', label: 'Grid' },
  { value: 'circle', label: 'Circle' },
  { value: 'auto', label: 'Auto' },
];

const NUMBERING: { value: PinNumberingMode; label: string }[] = [
  { value: 'manual', label: 'Manual #' },
  { value: 'sequential', label: 'Seq 1..N' },
  { value: 'row-col', label: 'Row · Col' },
  { value: 'col-row', label: 'Col · Row' },
];

/**
 * Per-side layout + numbering picker for a connector pinout. Writes to
 * `Block.pinout`. Defaults all shape-specific fields when switching shapes
 * so the renderer always has something sane to work with.
 */
export const LayoutControls: React.FC<LayoutControlsProps> = ({
  pinCount,
  pinout,
  onChange,
}) => {
  // With nothing stored, start from the same default the view draws, so
  // changing one control (numbering, say) does not silently change the shape.
  const base = pinout ?? defaultPinoutLayout(pinCount);
  const fallback = defaultPinoutLayout(pinCount);
  const shape: PinoutLayout['shape'] = base.shape;
  const mode: PinNumberingMode = base.numberingMode ?? 'manual';
  const cols = Math.max(1, Math.floor(base.cols ?? fallback.cols ?? 1) || 1);
  const rows = Math.max(1, Math.floor(base.rows ?? fallback.rows ?? 1) || 1);

  const emit = (patch: Partial<PinoutLayout>) => {
    onChange({
      ...base,
      shape,
      rows,
      cols,
      numberingMode: mode,
      ...patch,
    });
  };

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 6,
        background: theme.surface,
        border: `1px solid ${theme.line}`,
        borderRadius: theme.radiusControl,
        padding: 4,
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <SelectInput
        controlSize="sm"
        value={shape}
        onChange={(e) => emit({ shape: e.target.value as PinoutLayout['shape'] })}
        title="Connector shape"
        aria-label="Connector shape"
        style={{ width: 96 }}
      >
        {SHAPES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </SelectInput>

      {shape === 'rectangle' && (
        <>
          <TextInput
            controlSize="sm"
            type="number"
            min={1}
            max={20}
            value={rows}
            onChange={(e) => emit({ rows: Math.max(1, Math.min(20, (parseInt(e.target.value, 10) || 1))) })}
            title="Rows"
            aria-label="Rows"
            style={{ width: 52, textAlign: 'center' }}
          />
          <span aria-hidden="true" style={{ color: theme.inkFaint, fontSize: 11 }}>×</span>
          <TextInput
            controlSize="sm"
            type="number"
            min={1}
            max={20}
            value={cols}
            onChange={(e) => emit({ cols: Math.max(1, Math.min(20, (parseInt(e.target.value, 10) || 1))) })}
            title="Columns"
            aria-label="Columns"
            style={{ width: 52, textAlign: 'center' }}
          />
        </>
      )}

      {shape === 'circle' && (
        <TextInput
          controlSize="sm"
          type="number"
          min={20}
          max={300}
          step={10}
          value={pinout?.ringRadius ?? Math.max(60, pinCount * 8)}
          onChange={(e) => emit({ ringRadius: Math.max(20, Math.min(300, (parseInt(e.target.value, 10) || 60))) })}
          title="Ring radius"
          aria-label="Ring radius"
          style={{ width: 64, textAlign: 'center' }}
        />
      )}

      <SelectInput
        controlSize="sm"
        value={mode}
        onChange={(e) => emit({ numberingMode: e.target.value as PinNumberingMode })}
        title="Pin numbering mode"
        aria-label="Pin numbering mode"
        style={{ width: 120 }}
      >
        {NUMBERING.map((n) => (
          <option key={n.value} value={n.value}>
            {n.label}
          </option>
        ))}
      </SelectInput>
    </div>
  );
};

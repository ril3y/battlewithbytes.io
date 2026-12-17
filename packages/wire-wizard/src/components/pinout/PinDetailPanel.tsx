import React from 'react';
import type { ConnectionPoint, PinSignalType } from '../../lib/core/types';
import { Field, SelectInput, TextArea, TextInput } from '../ui/primitives';
import { theme } from '../ui/theme';

interface PinDetailPanelProps {
  blockLabel: string;
  pin: ConnectionPoint;
  /** Called with a partial update; flushes immediately to DiagramContext.updateConnectionPoint. */
  onChange: (updates: Partial<ConnectionPoint>) => void;
}

const SIGNAL_TYPES: PinSignalType[] = [
  'power',
  'ground',
  'signal',
  'data',
  'analog',
  'pwm',
  'rf',
];

export const PinDetailPanel: React.FC<PinDetailPanelProps> = ({
  blockLabel,
  pin,
  onChange,
}) => {
  return (
    <div
      style={{
        padding: 16,
        background: theme.surface,
        border: `1px solid ${theme.line}`,
        borderRadius: theme.radiusPanel,
        minWidth: 260,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        fontFamily: theme.fontMono,
        color: theme.ink,
        fontSize: 12,
      }}
    >
      <div style={{ fontSize: 11, color: theme.inkFaint }}>
        {blockLabel}
        {pin.pinNumber !== undefined && ` · pin ${pin.pinNumber}`}
      </div>

      <Field label="Label">
        <TextInput
          controlSize="sm"
          type="text"
          value={pin.label}
          onChange={(e) => onChange({ label: e.target.value })}
        />
      </Field>

      <Field label="Color">
        <TextInput
          controlSize="sm"
          type="text"
          value={pin.color}
          onChange={(e) => onChange({ color: e.target.value })}
        />
      </Field>
      <TextInput
        controlSize="sm"
        type="color"
        aria-label="Color picker"
        value={pin.color}
        onChange={(e) => onChange({ color: e.target.value })}
        style={{ width: '100%', marginTop: -6 }}
      />

      <Field label="Signal type">
        <SelectInput
          controlSize="sm"
          value={pin.signalType ?? ''}
          onChange={(e) => {
            const v = e.target.value;
            onChange({ signalType: v ? (v as PinSignalType) : undefined });
          }}
        >
          <option value="">— none —</option>
          {SIGNAL_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </SelectInput>
      </Field>

      <div style={{ display: 'flex', gap: 10 }}>
        <Field label="Voltage (V)" style={{ flex: 1 }}>
          <TextInput
            controlSize="sm"
            type="number"
            value={pin.voltage ?? ''}
            onChange={(e) => {
              const v = e.target.value;
              onChange({ voltage: v === '' ? undefined : Number(v) });
            }}
          />
        </Field>
        <Field label="Current (A)" style={{ flex: 1 }}>
          <TextInput
            controlSize="sm"
            type="number"
            value={pin.currentRating ?? ''}
            onChange={(e) => {
              const v = e.target.value;
              onChange({ currentRating: v === '' ? undefined : Number(v) });
            }}
          />
        </Field>
      </div>

      <Field label="Description">
        <TextArea
          controlSize="sm"
          value={pin.description ?? ''}
          onChange={(e) => onChange({ description: e.target.value })}
          rows={3}
        />
      </Field>
    </div>
  );
};

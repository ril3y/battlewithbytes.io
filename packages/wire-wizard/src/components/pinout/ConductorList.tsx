import React, { useEffect, useState } from 'react';
import type { Conductor, ConnectionPoint, WireGauge } from '../../lib/core/types';
import { getAvailableGauges } from '../../lib/wires/wireGaugeUtils';
import { IconButton, SelectInput, TextInput, XIcon } from '../ui/primitives';
import { theme } from '../ui/theme';

/**
 * Net name box. Renaming a net rewrites every wire and conductor on it, so
 * the text stays a local draft until blur or Enter: typing "AB" must not pass
 * through "A" and merge with an unrelated net of that name.
 */
const NetNameInput: React.FC<{ value: string; onCommit: (netName: string) => void }> = ({ value, onCommit }) => {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const commit = () => {
    const next = draft.trim();
    if (next !== value) onCommit(next);
    else setDraft(value);
  };
  return (
    <TextInput
      controlSize="sm"
      type="text"
      aria-label="Net name"
      placeholder="net name (Enter to apply to the whole net)"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
        // Revert the draft without closing the dialog this sits in.
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setDraft(value); }
      }}
      onClick={(e) => e.stopPropagation()}
    />
  );
};

interface ConductorListProps {
  conductors: Conductor[];
  /** Map of internal pin id → ConnectionPoint, for resolving labels of each end of the conductor. */
  leftPinMap: Map<string, ConnectionPoint>;
  rightPinMap: Map<string, ConnectionPoint>;
  /** Conductors are stored relative to the wire's from/to ends. Use this to know which side is "left". */
  fromIsLeft: boolean;
  focusedConductorId: string | null;
  onFocus: (conductorId: string | null) => void;
  onUpdate: (conductorId: string, updates: Partial<Conductor>) => void;
  onRemove: (conductorId: string) => void;
}

const GAUGES = getAvailableGauges();

const ROW_STYLE: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '36px 1fr 96px 28px',
  alignItems: 'center',
  gap: 8,
  padding: '8px 10px',
  fontFamily: theme.fontMono,
  fontSize: 11,
  color: theme.ink,
};

const NET_ROW_STYLE: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '36px 1fr',
  alignItems: 'center',
  gap: 8,
  padding: '0 10px 8px 10px',
};

export const ConductorList: React.FC<ConductorListProps> = ({
  conductors,
  leftPinMap,
  rightPinMap,
  fromIsLeft,
  focusedConductorId,
  onFocus,
  onUpdate,
  onRemove,
}) => {
  return (
    <div
      style={{
        background: theme.surface,
        border: `1px solid ${theme.line}`,
        borderRadius: theme.radiusPanel,
        overflow: 'hidden',
        fontFamily: theme.fontMono,
        color: theme.ink,
        fontSize: 11,
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        style={{
          padding: '10px 12px',
          borderBottom: `1px solid ${theme.line}`,
          fontSize: 12,
          fontWeight: 600,
          color: theme.ink,
        }}
      >
        Conductors [{conductors.length}]
      </div>

      {conductors.length === 0 ? (
        <div style={{ padding: 14, color: theme.inkMuted, fontSize: 11, lineHeight: 1.6 }}>
          No conductors yet.
          <div style={{ marginTop: 8, color: theme.inkFaint }}>
            <strong style={{ color: theme.ink }}>Shift+click</strong> a pin on one side, then
            click a pin on the other to create a conductor.
          </div>
        </div>
      ) : (
        <div style={{ maxHeight: '60vh', overflowY: 'auto' }}>
          {conductors.map((c) => {
            const lp = leftPinMap.get(fromIsLeft ? c.fromInternalPinId : c.toInternalPinId);
            const rp = rightPinMap.get(fromIsLeft ? c.toInternalPinId : c.fromInternalPinId);
            const focused = focusedConductorId === c.id;
            // The conductor's own colour: diagram data
            const swatch = c.color || lp?.color || rp?.color || '#888';
            const placeholder = `${lp?.label ?? '?'} ↔ ${rp?.label ?? '?'}`;
            return (
              <div
                key={c.id}
                onClick={() => onFocus(focused ? null : c.id)}
                style={{
                  background: focused ? theme.surface3 : 'transparent',
                  borderBottom: `1px solid ${theme.line}`,
                  borderLeft: `3px solid ${focused ? theme.accent : 'transparent'}`,
                  cursor: 'pointer',
                }}
              >
                <div style={ROW_STYLE}>
                  <TextInput
                    controlSize="sm"
                    type="color"
                    value={
                      /^#[0-9a-fA-F]{6}$/.test(swatch) ? swatch : '#888888'
                    }
                    onChange={(e) => onUpdate(c.id, { color: e.target.value })}
                    onClick={(e) => e.stopPropagation()}
                    title="Conductor color"
                    aria-label="Conductor color"
                    style={{ width: 36 }}
                  />
                  <TextInput
                    controlSize="sm"
                    type="text"
                    aria-label="Conductor label"
                    value={c.label ?? ''}
                    placeholder={placeholder}
                    onChange={(e) => onUpdate(c.id, { label: e.target.value })}
                    onClick={(e) => e.stopPropagation()}
                  />
                  <SelectInput
                    controlSize="sm"
                    aria-label="Conductor gauge"
                    value={c.gauge ?? ''}
                    onChange={(e) =>
                      onUpdate(c.id, { gauge: (e.target.value || undefined) as WireGauge | undefined })
                    }
                    onClick={(e) => e.stopPropagation()}
                  >
                    <option value="">— AWG —</option>
                    {GAUGES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </SelectInput>
                  <IconButton
                    label="Remove conductor"
                    variant="danger"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemove(c.id);
                    }}
                  >
                    <XIcon size={14} />
                  </IconButton>
                </div>
                {focused && (
                  <div style={NET_ROW_STYLE}>
                    <span style={{ fontSize: 11, color: theme.inkFaint, textAlign: 'right' }}>net</span>
                    <NetNameInput
                      value={c.netName ?? ''}
                      onCommit={(netName) => onUpdate(c.id, { netName: netName || undefined })}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

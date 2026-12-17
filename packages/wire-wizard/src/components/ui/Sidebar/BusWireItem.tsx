/**
 * Bus Wire Item
 * Individual wire displayed within bus group details
 */

import React, { useId } from 'react';
import type { Wire, Block, WireGauge } from '../../../lib/core/types';
import {
  getAvailableGauges,
  AWG_CURRENT_CAPACITY
} from '../../../lib/wires/wireGaugeUtils';
import { Button, ChevronRightIcon, FieldLabel, SelectInput, TextInput } from '../primitives';
import { theme } from '../theme';

interface BusWireItemProps {
  wire: Wire;
  currentWireId: string;
  isExpanded: boolean;
  wires: Wire[];
  blocks: Block[];
  onToggleExpand: () => void;
  setWires: (wires: Wire[] | ((prev: Wire[]) => Wire[])) => void;
  setBlocks: (blocks: Block[] | ((prev: Block[]) => Block[])) => void;
  removeWire: (wireId: string) => void;
  saveToHistory: () => void;
  updateWireAndConnectionColors: (wireId: string, color: string, wires: Wire[], blocks: Block[]) => {
    updatedWires: Wire[];
    updatedBlocks: Block[];
  };
}

export const BusWireItem: React.FC<BusWireItemProps> = ({
  wire,
  currentWireId,
  isExpanded,
  wires,
  blocks,
  onToggleExpand,
  setWires,
  setBlocks,
  removeWire,
  saveToHistory,
  updateWireAndConnectionColors
}) => {
  const availableGauges = getAvailableGauges();
  const nameId = useId();
  const colorId = useId();
  const gaugeId = useId();

  // Update wire gauge
  const updateWireGauge = (gauge: WireGauge | '') => {
    setWires(wires.map(w =>
      w.id === wire.id ? { ...w, wireGauge: gauge || undefined } : w
    ));
  };

  const stop = (e: React.SyntheticEvent) => e.stopPropagation();
  const labelStyle: React.CSSProperties = { fontSize: 11, marginBottom: 4 };

  return (
    <div style={{
      background: wire.id === currentWireId ? theme.surface3 : theme.surface2,
      padding: 6,
      borderRadius: theme.radiusControl,
      marginBottom: 4,
      borderLeft: `3px solid ${wire.color}`
    }}>
      {/* Wire header with expand arrow */}
      <Button
        variant="ghost"
        aria-expanded={isExpanded}
        onClick={(e) => {
          e.stopPropagation();
          onToggleExpand();
        }}
        style={{ width: '100%', justifyContent: 'flex-start', padding: '0 6px', color: theme.ink }}
      >
        <ChevronRightIcon
          size={14}
          style={{ transition: 'transform 0.2s', transform: isExpanded ? 'rotate(90deg)' : 'none' }}
        />
        <span style={{ flex: 1, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {wire.label || 'Wire'}
        </span>
        <span
          aria-hidden="true"
          style={{
            width: 20,
            height: 20,
            background: wire.color,
            border: `1px solid ${theme.lineStrong}`,
            borderRadius: 2,
            marginLeft: 5
          }}
        />
      </Button>

      {/* Expanded properties */}
      {isExpanded && (
        <div style={{ marginTop: 8, paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div>
            <FieldLabel htmlFor={nameId} style={labelStyle}>Wire name</FieldLabel>
            <TextInput
              id={nameId}
              controlSize="sm"
              type="text"
              value={wire.label || ''} // Allow empty string for editing
              placeholder="Wire name"
              onChange={(e) => {
                e.stopPropagation();
                setWires(wires.map(w =>
                  w.id === wire.id ? { ...w, label: e.target.value } : w
                ));
              }}
              onBlur={() => saveToHistory()}
              onClick={stop}
            />
          </div>
          <div>
            <FieldLabel htmlFor={colorId} style={labelStyle}>Wire color</FieldLabel>
            <TextInput
              id={colorId}
              controlSize="sm"
              type="color"
              value={wire.color}
              onChange={(e) => {
                e.stopPropagation();
                const { updatedWires, updatedBlocks } = updateWireAndConnectionColors(
                  wire.id,
                  e.target.value,
                  wires,
                  blocks
                );
                setWires(updatedWires);
                setBlocks(updatedBlocks);
                saveToHistory();
              }}
              onClick={stop}
              style={{ width: '100%' }}
            />
          </div>

          {/* Gauge Selector for Bus Wire */}
          <div>
            <FieldLabel htmlFor={gaugeId} style={labelStyle}>Wire gauge</FieldLabel>
            <SelectInput
              id={gaugeId}
              controlSize="sm"
              value={wire.wireGauge || ''}
              onChange={(e) => {
                updateWireGauge(e.target.value as WireGauge | '');
                saveToHistory();
              }}
              onClick={stop}
            >
              <option value="">Default (2px)</option>
              {availableGauges.map(gauge => (
                <option key={gauge} value={gauge}>
                  {gauge} ({AWG_CURRENT_CAPACITY[gauge]}A)
                </option>
              ))}
            </SelectInput>
          </div>

          <Button
            variant="secondary"
            style={{ width: '100%' }}
            onClick={(e) => {
              e.stopPropagation();
              // Remove this wire from the bus
              const wireWithoutBusGroup = { ...wire };
              delete wireWithoutBusGroup.busGroupId;
              setWires(wires.map(w => w.id === wire.id ? wireWithoutBusGroup : w));
              saveToHistory();
            }}
          >
            Remove from bus
          </Button>
          <Button
            variant="danger"
            style={{ width: '100%' }}
            onClick={(e) => {
              e.stopPropagation();
              removeWire(wire.id);
            }}
          >
            Delete wire
          </Button>
        </div>
      )}
    </div>
  );
};

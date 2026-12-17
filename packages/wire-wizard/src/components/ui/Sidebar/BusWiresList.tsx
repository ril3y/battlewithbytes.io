/**
 * Bus Wires List
 * Shows detailed list of wires within a bus group
 */

import React, { useId } from 'react';
import type { Wire, Block } from '../../../lib/core/types';
import { BusWireItem } from './BusWireItem';
import { TextInput } from '../primitives';
import { theme } from '../theme';

interface BusWiresListProps {
  currentWireId: string;
  busGroupId: string;
  busGroupWires: Wire[];
  busGroups: Record<string, { name: string; rotation?: number }>;
  expandedBusWires: Set<string>;
  wires: Wire[];
  blocks: Block[];
  setExpandedBusWires: (wires: Set<string>) => void;
  setBusGroups: (groups: Record<string, { name: string; rotation?: number }>) => void;
  setWires: (wires: Wire[] | ((prev: Wire[]) => Wire[])) => void;
  setBlocks: (blocks: Block[] | ((prev: Block[]) => Block[])) => void;
  removeWire: (wireId: string) => void;
  saveToHistory: () => void;
  updateWireAndConnectionColors: (wireId: string, color: string, wires: Wire[], blocks: Block[]) => {
    updatedWires: Wire[];
    updatedBlocks: Block[];
  };
}

export const BusWiresList: React.FC<BusWiresListProps> = ({
  currentWireId,
  busGroupId,
  busGroupWires,
  busGroups,
  expandedBusWires,
  wires,
  blocks,
  setExpandedBusWires,
  setBusGroups,
  setWires,
  setBlocks,
  removeWire,
  saveToHistory,
  updateWireAndConnectionColors
}) => {
  const nameId = useId();
  return (
    <div style={{
      background: theme.surface,
      padding: 10,
      borderRadius: theme.radiusPanel,
      marginBottom: 10,
      border: `1px solid ${theme.line}`
    }}>
      <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8, color: theme.ink, display: 'flex', alignItems: 'center', gap: 8, fontFamily: theme.fontMono }}>
        <label htmlFor={nameId}>Bus:</label>
        <TextInput
          id={nameId}
          controlSize="sm"
          type="text"
          value={busGroups[busGroupId]?.name || 'Unnamed'}
          onChange={(e) => {
            e.stopPropagation();
            setBusGroups({
              ...busGroups,
              [busGroupId]: { name: e.target.value }
            });
          }}
          onBlur={() => saveToHistory()}
          style={{ flex: 1 }}
          onClick={(e) => e.stopPropagation()}
        />
        <span style={{ whiteSpace: 'nowrap', color: theme.inkMuted, fontWeight: 400 }}>[{busGroupWires.length} wires]</span>
      </div>
      {busGroupWires.map(busWire => {
        const isExpanded = expandedBusWires.has(busWire.id);
        return (
          <BusWireItem
            key={busWire.id}
            wire={busWire}
            currentWireId={currentWireId}
            isExpanded={isExpanded}
            wires={wires}
            blocks={blocks}
            onToggleExpand={() => {
              const newExpanded = new Set(expandedBusWires);
              if (isExpanded) {
                newExpanded.delete(busWire.id);
              } else {
                newExpanded.add(busWire.id);
              }
              setExpandedBusWires(newExpanded);
            }}
            setWires={setWires}
            setBlocks={setBlocks}
            removeWire={removeWire}
            saveToHistory={saveToHistory}
            updateWireAndConnectionColors={updateWireAndConnectionColors}
          />
        );
      })}
    </div>
  );
};

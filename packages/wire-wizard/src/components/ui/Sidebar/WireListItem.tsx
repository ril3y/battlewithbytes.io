/**
 * Wire List Item
 * Individual wire item with editing controls
 */

import React, { useId, useState } from 'react';
import type { Wire, WireGauge } from '../../../lib/core/types';
import { useDiagram } from '../../../lib/core/contexts/DiagramContext';
import { useSelection } from '../../../lib/core/contexts/SelectionContext';
import { useInteraction } from '../../../lib/core/contexts/InteractionContext';
import { useBusOperations } from '../../../lib/bus/hooks/useBusOperations';
import { BusWiresList } from './BusWiresList';
import {
  getAvailableGauges,
  getAllSegmentGauges,
  setSegmentGauge,
  AWG_CURRENT_CAPACITY
} from '../../../lib/wires/wireGaugeUtils';
import { updateWireAndConnectionColors } from '../../../lib/wires/wireUtils';
import {
  Button,
  Checkbox,
  ChevronDownIcon,
  ChevronRightIcon,
  FieldLabel,
  IconButton,
  PlusIcon,
  SelectInput,
  TextInput,
  XIcon,
} from '../primitives';
import { theme } from '../theme';

/** Small caption above a sidebar control. */
const captionStyle: React.CSSProperties = { fontSize: 11, marginBottom: 4 };

interface WireListItemProps {
  wire: Wire;
}

export const WireListItem: React.FC<WireListItemProps> = ({
  wire,
}) => {
  // Get state from contexts
  const {
    wires,
    setWires,
    blocks,
    setBlocks,
    busGroups,
    setBusGroups,
    removeWire,
    addBendPointToWire,
    removeBendPoint,
    saveToHistory
  } = useDiagram();

  const {
    isWireSelected,
    isWireInMultiSelect,
    selectWire,
    toggleWireSelection,
    selectedWireIds,
    setSelectedWireIds
  } = useSelection();

  const {
    isBusGroupMode,
    setBusGroupMode,
    expandedBusWires,
    setExpandedBusWires,
    setAddingToBusWireId
  } = useInteraction();

  // Initialize bus operations hook
  const { ungroupBus } = useBusOperations({
    wires,
    setWires,
    busGroups,
    setBusGroups,
    selectedWireIds,
    setSelectedWireIds,
    saveToHistory,
    setBusGroupMode,
    setAddingToBusWireId
  });

  const busGroupWires = wires.filter(w => w.busGroupId && w.busGroupId === wire.busGroupId);
  const isInBus = !!wire.busGroupId;
  const isSelected = isWireSelected(wire.id);
  const isMultiSelected = isWireInMultiSelect(wire.id);
  const [showGaugeSettings, setShowGaugeSettings] = useState(false);
  const ids = useId();
  const netId = `${ids}-net`;
  const sheathId = `${ids}-sheath`;
  const colorId = `${ids}-color`;
  const gaugeId = `${ids}-gauge`;
  const busId = `${ids}-bus`;

  // Get available gauges and current segment gauges
  const availableGauges = getAvailableGauges();
  const segmentGauges = getAllSegmentGauges(wire);
  const segmentCount = wire.bendPoints.length + 1;

  // Update wire gauge
  const updateWireGauge = (gauge: WireGauge | '') => {
    setWires(wires.map(w =>
      w.id === wire.id ? { ...w, wireGauge: gauge || undefined } : w
    ));
  };

  // Update specific segment gauge
  const updateSegmentGaugeValue = (segmentIndex: number, gauge: WireGauge | null) => {
    const updatedWire = setSegmentGauge(wire, segmentIndex, gauge);
    setWires(wires.map(w => w.id === wire.id ? updatedWire : w));
  };

  return (
    <div
      onClick={() => {
        if (isBusGroupMode) {
          toggleWireSelection(wire.id);
        } else {
          selectWire(wire.id);
        }
      }}
      style={{
        background: isMultiSelected ? theme.surface3 : (isSelected ? theme.surface2 : theme.surface),
        padding: 8,
        borderRadius: theme.radiusControl,
        marginBottom: 5,
        border: `1px solid ${isMultiSelected ? theme.info : (isSelected ? theme.accent : theme.line)}`,
        // The wire's own colour: diagram data.
        borderLeft: `3px solid ${wire.color}`,
        cursor: 'pointer'
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 12, color: theme.ink, fontFamily: theme.fontMono }}>
            {isInBus ? (
              <span style={{ color: theme.info, fontWeight: 600 }}>
                {busGroups[wire.busGroupId!]?.name || 'Unnamed bus'} (bus group)
              </span>
            ) : (
              <span>{wire.label && wire.label !== 'Wire' ? wire.label : 'Wire'}</span>
            )}
          </div>
          <IconButton
            label="Delete wire"
            variant="danger"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              removeWire(wire.id);
            }}
          >
            <XIcon size={14} />
          </IconButton>
        </div>
      </div>
      {isSelected && (
        <div style={{ marginTop: '8px' }}>
          <div style={{ marginBottom: 8, display: 'flex', gap: 6 }}>
            <Button
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                addBendPointToWire(wire.id);
              }}
            >
              <PlusIcon size={14} /> Bend point
            </Button>
            {isInBus && (
              <Button
                variant="secondary"
                onClick={(e) => {
                  e.stopPropagation();
                  if (wire.busGroupId) {
                    ungroupBus(wire.busGroupId);
                  }
                }}
              >
                Ungroup bus
              </Button>
            )}
          </div>

          {/* Net Name - For electrical connectivity */}
          {!isInBus && (
            <div style={{ marginBottom: 10 }}>
              <FieldLabel htmlFor={netId} style={captionStyle}>
                Electrical net / signal name
              </FieldLabel>
              <TextInput
                id={netId}
                controlSize="sm"
                type="text"
                placeholder="Enter net name (e.g., CAN_H, 12V_MAIN)"
                value={wire.netName || ''}
                onChange={(e) => {
                  e.stopPropagation();
                  const newNetName = e.target.value;

                  // Find all electrically connected wires (via junctions or block connections)
                  const connectedWireIds = new Set<string>([wire.id]);
                  const wiresToCheck = [wire];
                  const checkedWires = new Set<string>();

                  // Breadth-first search for all connected wires
                  while (wiresToCheck.length > 0) {
                    const currentWire = wiresToCheck.pop()!;
                    if (checkedWires.has(currentWire.id)) continue;
                    checkedWires.add(currentWire.id);

                    // Find wires connected via junctions
                    wires.forEach(w => {
                      if (checkedWires.has(w.id)) return;

                      // Check if they share a junction point
                      const sharesJunction =
                        // Current wire's endpoints match other wire's endpoints
                        (currentWire.fromJunctionX !== undefined && currentWire.fromJunctionY !== undefined &&
                          ((w.fromJunctionX === currentWire.fromJunctionX && w.fromJunctionY === currentWire.fromJunctionY) ||
                            (w.toJunctionX === currentWire.fromJunctionX && w.toJunctionY === currentWire.fromJunctionY))) ||
                        (currentWire.toJunctionX !== undefined && currentWire.toJunctionY !== undefined &&
                          ((w.fromJunctionX === currentWire.toJunctionX && w.fromJunctionY === currentWire.toJunctionY) ||
                            (w.toJunctionX === currentWire.toJunctionX && w.toJunctionY === currentWire.toJunctionY)));

                      // Check if they share a block connection point
                      const sharesBlockConnection =
                        (currentWire.fromBlockId && currentWire.fromPointId &&
                          w.fromBlockId === currentWire.fromBlockId && w.fromPointId === currentWire.fromPointId) ||
                        (currentWire.fromBlockId && currentWire.fromPointId &&
                          w.toBlockId === currentWire.fromBlockId && w.toPointId === currentWire.fromPointId) ||
                        (currentWire.toBlockId && currentWire.toPointId &&
                          w.fromBlockId === currentWire.toBlockId && w.fromPointId === currentWire.toPointId) ||
                        (currentWire.toBlockId && currentWire.toPointId &&
                          w.toBlockId === currentWire.toBlockId && w.toPointId === currentWire.toPointId);

                      if (sharesJunction || sharesBlockConnection) {
                        connectedWireIds.add(w.id);
                        wiresToCheck.push(w);
                      }
                    });
                  }

                  // Update net name for all connected wires
                  setWires(wires.map(w =>
                    connectedWireIds.has(w.id) ? { ...w, netName: newNetName } : w
                  ));
                }}
                onBlur={() => saveToHistory()}
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          )}

          {/* Bus Sheath Color - Only for buses */}
          {isInBus && (
            <div style={{ marginBottom: 10 }}>
              <FieldLabel htmlFor={sheathId} style={captionStyle}>
                Bus sheath color (outer)
              </FieldLabel>
              <TextInput
                id={sheathId}
                controlSize="md"
                type="color"
                value={busGroups[wire.busGroupId!]?.color || '#555555'}
                onChange={(e) => {
                  e.stopPropagation();
                  const busId = wire.busGroupId!;
                  setBusGroups({
                    ...busGroups,
                    [busId]: { ...busGroups[busId], color: e.target.value }
                  });
                  saveToHistory();
                }}
                onBlur={() => saveToHistory()}
                onClick={(e) => e.stopPropagation()}
                style={{ width: '100%' }}
              />
            </div>
          )}

          {/* Wire Color - Updates wire and connection point colors */}
          <div style={{ marginBottom: 10 }}>
            <FieldLabel htmlFor={colorId} style={captionStyle}>
              {isInBus ? 'Inner wire color' : 'Wire color'}
            </FieldLabel>
            <TextInput
              id={colorId}
              controlSize="md"
              type="color"
              value={wire.color}
              onChange={(e) => {
                e.stopPropagation();
                // This function returns new objects, we need to set them
                const { updatedWires, updatedBlocks } = updateWireAndConnectionColors(
                  wire.id,
                  e.target.value,
                  wires,
                  blocks
                );
                setWires(updatedWires);
                setBlocks(updatedBlocks);
              }}
              onBlur={() => saveToHistory()}
              onClick={(e) => e.stopPropagation()}
              style={{ width: '100%' }}
            />
          </div>

          {/* Wire Gauge Settings */}
          <div style={{ marginBottom: '10px' }}>
            <Button
              variant="ghost"
              aria-expanded={showGaugeSettings}
              aria-controls={gaugeId}
              onClick={(e) => {
                e.stopPropagation();
                setShowGaugeSettings(!showGaugeSettings);
              }}
              style={{ width: '100%', justifyContent: 'space-between', padding: '0 6px' }}
            >
              <span>Wire gauge (thickness)</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: theme.accent }}>
                {showGaugeSettings ? <ChevronDownIcon size={14} /> : <ChevronRightIcon size={14} />}
                {showGaugeSettings ? 'Hide' : 'Show'}
              </span>
            </Button>

            {showGaugeSettings && (
              <div
                id={gaugeId}
                style={{
                  background: theme.surface,
                  border: `1px solid ${theme.line}`,
                  borderRadius: theme.radiusControl,
                  padding: 8,
                  marginTop: 5
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Default wire gauge */}
                <div style={{ marginBottom: 10 }}>
                  <FieldLabel htmlFor={`${gaugeId}-default`} style={captionStyle}>
                    Default gauge (all segments)
                  </FieldLabel>
                  <SelectInput
                    id={`${gaugeId}-default`}
                    controlSize="sm"
                    value={wire.wireGauge || ''}
                    onChange={(e) => {
                      updateWireGauge(e.target.value as WireGauge | '');
                      saveToHistory();
                    }}
                  >
                    <option value="">None (2px default)</option>
                    {availableGauges.map(gauge => (
                      <option key={gauge} value={gauge}>
                        {gauge} ({AWG_CURRENT_CAPACITY[gauge]}A)
                      </option>
                    ))}
                  </SelectInput>
                </div>

                {/* Per-segment gauge overrides */}
                {segmentCount > 1 && (
                  <>
                    <div style={{
                      fontSize: 11,
                      color: theme.inkMuted,
                      fontFamily: theme.fontMono,
                      marginBottom: 6,
                      borderTop: `1px solid ${theme.line}`,
                      paddingTop: 8
                    }}>
                      Per-segment overrides
                    </div>
                    {Array.from({ length: segmentCount }).map((_, index) => {
                      const currentGauge = segmentGauges[index];
                      const hasOverride = wire.segmentGauges?.some(sg => sg.segmentIndex === index);

                      return (
                        <div key={index} style={{ marginBottom: 6 }}>
                          <FieldLabel
                            htmlFor={`${gaugeId}-seg-${index}`}
                            style={{
                              fontSize: 11,
                              marginBottom: 2,
                              color: hasOverride ? theme.accent : theme.inkFaint,
                              fontWeight: hasOverride ? 600 : 400
                            }}
                          >
                            Segment {index + 1}
                            {index === 0 && ' (start → bend 1)'}
                            {index > 0 && index < segmentCount - 1 && ` (bend ${index} → bend ${index + 1})`}
                            {index === segmentCount - 1 && index > 0 && ` (bend ${index} → end)`}
                            {hasOverride && ' (override)'}
                          </FieldLabel>
                          <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                            <SelectInput
                              id={`${gaugeId}-seg-${index}`}
                              controlSize="sm"
                              value={hasOverride && currentGauge ? currentGauge : ''}
                              onChange={(e) => {
                                const value = e.target.value as WireGauge | '';
                                updateSegmentGaugeValue(index, value || null);
                                saveToHistory();
                              }}
                              style={{ flex: 1 }}
                            >
                              <option value="">
                                {wire.wireGauge ? `Use default (${wire.wireGauge})` : 'Use default (2px)'}
                              </option>
                              {availableGauges.map(gauge => (
                                <option key={gauge} value={gauge}>
                                  {gauge} ({AWG_CURRENT_CAPACITY[gauge]}A)
                                </option>
                              ))}
                            </SelectInput>
                            {hasOverride && (
                              <IconButton
                                label="Remove override"
                                variant="danger"
                                size="sm"
                                onClick={() => {
                                  updateSegmentGaugeValue(index, null);
                                  saveToHistory();
                                }}
                              >
                                <XIcon size={14} />
                              </IconButton>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </>
                )}

                <div style={{
                  fontSize: 11,
                  color: theme.inkFaint,
                  marginTop: 8,
                  padding: 6,
                  background: theme.ground,
                  borderRadius: theme.radiusControl,
                  lineHeight: 1.4
                }}>
                  Tip: set a default gauge for the whole wire, then override specific segments that need different thickness (e.g., high-current sections)
                </div>
              </div>
            )}
          </div>

          {/* Bus Assignment - Available for all wires */}
          <div style={{ marginBottom: 10 }}>
            <FieldLabel htmlFor={busId} style={captionStyle}>
              Bus assignment (visual bundling)
            </FieldLabel>
            <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
              <SelectInput
                id={busId}
                controlSize="sm"
                value={wire.busGroupId || ''}
                onChange={(e) => {
                  e.stopPropagation();
                  const selectedBusId = e.target.value;

                  if (!selectedBusId) {
                    // Remove from bus (None/Ungroup Wire)
                    if (wire.busGroupId) {
                      const oldBusId = wire.busGroupId;
                      const wireWithoutBusGroup = { ...wire };
                      delete wireWithoutBusGroup.busGroupId;
                      setWires(wires.map(w => w.id === wire.id ? wireWithoutBusGroup : w));

                      // Check if old bus will be empty
                      const wiresInOldBus = wires.filter(w => w.busGroupId === oldBusId && w.id !== wire.id);
                      if (wiresInOldBus.length === 0) {
                        // Clean up old bus
                        const rest = { ...busGroups };
                        delete rest[oldBusId];
                        setBusGroups(rest);
                      }
                      saveToHistory();
                    }
                  } else if (selectedBusId === '__delete__') {
                    // Delete bus group (ungroup all wires)
                    if (wire.busGroupId) {
                      const confirmDelete = window.confirm("Are you sure you want to delete this bus group? All wires will be ungrouped.");
                      if (!confirmDelete) return;

                      const busIdToDelete = wire.busGroupId;

                      // Remove bus group ID from all wires in this bus
                      setWires(wires.map(w =>
                        w.busGroupId === busIdToDelete ? { ...w, busGroupId: undefined } : w
                      ));

                      // Remove the bus group definition
                      const remainingBusGroups = { ...busGroups };
                      delete remainingBusGroups[busIdToDelete];
                      setBusGroups(remainingBusGroups);
                      saveToHistory();
                    }
                  } else if (selectedBusId === '__new__') {
                    // Create new bus - will be handled by the input field
                    if (wire.busGroupId) {
                      const confirmMove = window.confirm("This wire is already in a bus. Do you want to move it to a new bus group?");
                      if (!confirmMove) return;

                      // Check if old bus will be empty
                      const oldBusId = wire.busGroupId;
                      const wiresInOldBus = wires.filter(w => w.busGroupId === oldBusId && w.id !== wire.id);
                      if (wiresInOldBus.length === 0) {
                        const remainingBusGroups = { ...busGroups };
                        delete remainingBusGroups[oldBusId];
                        setBusGroups(remainingBusGroups);
                      }
                    }

                    const newBusId = `bus_${Date.now()}`;
                    const newBusName = 'New Bus';

                    setBusGroups({
                      ...busGroups,
                      [newBusId]: { name: newBusName }
                    });
                    setWires(wires.map(w =>
                      w.id === wire.id ? { ...w, busGroupId: newBusId } : w
                    ));
                    saveToHistory();
                  } else {
                    // Assign to existing bus
                    // Check if old bus will be empty (if moving from one bus to another)
                    if (wire.busGroupId && wire.busGroupId !== selectedBusId) {
                      const oldBusId = wire.busGroupId;
                      const wiresInOldBus = wires.filter(w => w.busGroupId === oldBusId && w.id !== wire.id);
                      if (wiresInOldBus.length === 0) {
                        const rest = { ...busGroups };
                        delete rest[oldBusId];
                        setBusGroups(rest);
                      }
                    }

                    setWires(wires.map(w =>
                      w.id === wire.id ? { ...w, busGroupId: selectedBusId } : w
                    ));
                    saveToHistory();
                  }
                }}
                onClick={(e) => e.stopPropagation()}
                style={{ flex: 1 }}
              >
                <option value="">None (ungroup wire)</option>
                {wire.busGroupId && (
                  <option value="__delete__">Delete bus (ungroup all)</option>
                )}
                <option disabled>──────────</option>
                <option value="" disabled style={{ display: 'none' }}>None</option>
                {Object.entries(busGroups).map(([busId, busData]) => (
                  <option key={busId} value={busId}>
                    {busData.name}
                  </option>
                ))}
                <option value="__new__">Create new bus</option>
              </SelectInput>
            </div>
          </div>

          {isInBus && (
            <div style={{ marginBottom: 5 }} onClick={(e) => e.stopPropagation()}>
              <Checkbox
                label="Show colored stripes"
                checked={wire.showColoredStripes || false}
                onChange={(e) => {
                  e.stopPropagation();
                  // Update all wires in the bus group
                  if (wire.busGroupId) {
                    setWires(wires.map(w =>
                      w.busGroupId === wire.busGroupId
                        ? { ...w, showColoredStripes: e.target.checked }
                        : w
                    ));
                    saveToHistory();
                  }
                }}
              />
            </div>
          )}

          {/* Show all wires in this bus group */}
          {isInBus && wire.busGroupId && (
            <BusWiresList
              currentWireId={wire.id}
              busGroupId={wire.busGroupId}
              busGroupWires={busGroupWires}
              busGroups={busGroups}
              expandedBusWires={expandedBusWires}
              wires={wires}
              blocks={blocks}
              setExpandedBusWires={setExpandedBusWires}
              setBusGroups={setBusGroups}
              setWires={setWires}
              setBlocks={setBlocks}
              removeWire={removeWire}
              saveToHistory={saveToHistory}
              updateWireAndConnectionColors={(wireId, color) => {
                const result = updateWireAndConnectionColors(wireId, color, wires, blocks);
                setWires(result.updatedWires);
                setBlocks(result.updatedBlocks);
                return result;
              }}
            />
          )}

          {/* Bend Points Panel */}
          <div style={{
            background: theme.surface,
            borderRadius: theme.radiusPanel,
            border: `1px solid ${theme.line}`,
            padding: 10,
            marginTop: 10
          }}>
            <div style={{
              fontSize: 12,
              color: theme.inkMuted,
              fontFamily: theme.fontMono,
              borderBottom: `1px solid ${theme.line}`,
              paddingBottom: 5,
              marginBottom: 8,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <span>Bend points ({wire.bendPoints.length})</span>
            </div>

            {wire.bendPoints.length === 0 ? (
              <div style={{ fontSize: 11, color: theme.inkFaint, marginBottom: 8 }}>
                No bend points.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 8 }}>
                {wire.bendPoints.map((_, idx) => (
                  <div key={idx} style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: theme.surface2,
                    padding: '2px 4px 2px 8px',
                    borderRadius: theme.radiusControl,
                    border: `1px solid ${theme.line}`
                  }}>
                    <span style={{ fontSize: 11, color: theme.ink, fontFamily: theme.fontMono }}>Bend {idx + 1}</span>
                    <IconButton
                      label={`Delete bend point ${idx + 1}`}
                      variant="danger"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeBendPoint(wire.id, idx);
                      }}
                    >
                      <XIcon size={14} />
                    </IconButton>
                  </div>
                ))}
              </div>
            )}

            <Button
              variant="outline"
              style={{ width: '100%' }}
              onClick={(e) => {
                e.stopPropagation();
                addBendPointToWire(wire.id);
              }}
            >
              <PlusIcon size={14} /> Add bend point
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

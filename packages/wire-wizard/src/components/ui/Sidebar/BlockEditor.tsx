/**
 * Block Editor
 * Edit properties of selected block including connection points
 *
 * Refactored to use React contexts instead of receiving all props.
 */

import React, { useEffect, useId, useState } from 'react';
import type { BlockShape } from '../../../lib/core/types';
import { isSafeColor } from '../../../lib/core/safeColor';
import type { BlockEditorProps } from './types';
import { useDiagram } from '../../../lib/core/contexts/DiagramContext';
import { useSelection } from '../../../lib/core/contexts/SelectionContext';
import { useInteraction } from '../../../lib/core/contexts/InteractionContext';
import {
  Button,
  Checkbox,
  FieldLabel,
  IconButton,
  PlusIcon,
  SelectInput,
  TextArea,
  TextInput,
  TrashIcon,
  XIcon,
} from '../primitives';
import { theme } from '../theme';

/** Parse a numeric input; null while the field is empty or unparsable. */
function finiteInt(raw: string): number | null {
  const n = parseInt(raw, 10);
  return Number.isFinite(n) ? n : null;
}

/**
 * Free-text color field. What the user types stays a local draft; it is
 * committed on blur or Enter only if it is a complete, valid color, and
 * otherwise reverts. Partial input ("blu", "#1234" on the way to "#123456")
 * never reaches the diagram or its autosave.
 */
export const ColorTextInput: React.FC<{
  value: string;
  onCommit: (color: string) => void;
  style?: React.CSSProperties;
  'aria-label'?: string;
}> = ({ value, onCommit, style, 'aria-label': ariaLabel }) => {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const valid = isSafeColor(draft);
  const commit = () => {
    const next = draft.trim();
    if (isSafeColor(next) && next !== value) onCommit(next);
    else setDraft(value);
  };
  return (
    <TextInput
      controlSize="sm"
      type="text"
      value={draft}
      aria-label={ariaLabel}
      aria-invalid={!valid}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit();
        if (e.key === 'Escape') setDraft(value);
      }}
      style={style}
    />
  );
};

const panelStyle: React.CSSProperties = {
  background: theme.surface,
  padding: 12,
  borderRadius: theme.radiusPanel,
  border: `1px solid ${theme.line}`,
  marginBottom: 16,
};

const sectionTitle: React.CSSProperties = {
  margin: 0,
  fontSize: 12,
  fontWeight: 600,
  color: theme.ink,
  fontFamily: theme.fontMono,
};

const fieldGap: React.CSSProperties = { marginBottom: 10 };

/** A range slider with its caption, tied together. */
const RangeField: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  style?: React.CSSProperties;
}> = ({ label, value, min, max, step, onChange, style }) => {
  const id = useId();
  return (
    <div style={style}>
      <FieldLabel htmlFor={id} style={{ marginBottom: 4 }}>
        {label}
      </FieldLabel>
      <TextInput
        id={id}
        controlSize="sm"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => {
          const v = finiteInt(e.target.value);
          if (v !== null) onChange(v);
        }}
      />
    </div>
  );
};

export const BlockEditor: React.FC<BlockEditorProps> = ({
  editingPoint,
  setEditingPoint
}) => {
  // Get state and actions from contexts
  const {
    blocks,
    updateBlock,
    removeBlock,
    addConnectionPoint,
    removeConnectionPoint,
    updateConnectionPoint
  } = useDiagram();

  const {
    selectedBlockId,
    selectedPointId,
    selectPoint
  } = useSelection();

  const {
    placementMode,
    startPlacement,
    stopPlacement
  } = useInteraction();

  const uid = useId();

  // Find the selected block
  const selectedBlock = blocks.find(b => b.id === selectedBlockId);

  // Check if the block is an SVG component (custom or generated)
  // We'll hide Color and Shape inputs for these as they don't apply
  const isSvgBlock = selectedBlock ? !!(selectedBlock.svgComponent || selectedBlock.componentType) : false;

  // Handler for adding connection point - uses selectedBlockId from context
  const handleAddConnectionPoint = () => {
    if (selectedBlockId) {
      addConnectionPoint(selectedBlockId);
    }
  };

  // Handler for removing connection point - uses selectedBlockId from context
  const handleRemoveConnectionPoint = (pointId: string) => {
    if (selectedBlockId) {
      removeConnectionPoint(selectedBlockId, pointId);
    }
  };

  if (!selectedBlock) {
    return (
      <div style={{
        background: theme.surface,
        padding: 20,
        borderRadius: theme.radiusPanel,
        border: `1px dashed ${theme.lineStrong}`,
        textAlign: 'center',
        color: theme.inkMuted,
        marginBottom: 20
      }}>
        Click a block to edit
      </div>
    );
  }

  return (
    <>
      <div style={{ ...panelStyle, border: `1px solid ${theme.lineStrong}` }}>
        <h3 style={{ margin: '0 0 12px 0', fontSize: 14, color: theme.ink, fontFamily: theme.fontMono }}>
          {selectedBlock.label}
        </h3>

        {/* Label */}
        <div style={fieldGap}>
          <FieldLabel htmlFor={`${uid}-label`}>Label</FieldLabel>
          <TextArea
            id={`${uid}-label`}
            controlSize="sm"
            value={selectedBlock.label}
            onChange={(e) => updateBlock(selectedBlock.id, { label: e.target.value })}
            rows={3}
          />
        </div>

        {/* Color - Only for non-SVG blocks */}
        {!isSvgBlock && (
          <div style={fieldGap}>
            <FieldLabel htmlFor={`${uid}-color`}>Color</FieldLabel>
            <div style={{ display: 'flex', gap: 6 }}>
              <TextInput
                id={`${uid}-color`}
                controlSize="sm"
                type="color"
                value={selectedBlock.color}
                onChange={(e) => updateBlock(selectedBlock.id, { color: e.target.value })}
              />
              <ColorTextInput
                aria-label="Color value"
                value={selectedBlock.color}
                onCommit={(color) => updateBlock(selectedBlock.id, { color })}
                style={{ flex: 1 }}
              />
            </div>
          </div>
        )}

        {/* Shape - Only for non-SVG blocks */}
        {!isSvgBlock && (
          <div style={fieldGap}>
            <FieldLabel htmlFor={`${uid}-shape`}>Shape</FieldLabel>
            <SelectInput
              id={`${uid}-shape`}
              controlSize="sm"
              value={selectedBlock.shape}
              onChange={(e) => updateBlock(selectedBlock.id, { shape: e.target.value as BlockShape })}
            >
              <option value="rectangle">Rectangle</option>
              <option value="rounded">Rounded</option>
              <option value="circle">Circle</option>
            </SelectInput>
          </div>
        )}

        {/* Position (for debugging grid alignment) */}
        <div style={{ ...fieldGap, padding: 8, background: theme.ground, borderRadius: theme.radiusControl, border: `1px solid ${theme.line}` }}>
          <div style={{ fontSize: 11, color: theme.inkFaint, marginBottom: 3 }}>Position</div>
          <div style={{ fontSize: 11, color: theme.ink, fontFamily: theme.fontMono }}>
            X: {selectedBlock.x}px, Y: {selectedBlock.y}px
          </div>
        </div>

        {/* Display Settings */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
          <Checkbox
            label="Show label"
            checked={selectedBlock.showLabel !== false} // Default to true
            onChange={(e) => updateBlock(selectedBlock.id, { showLabel: e.target.checked })}
          />
          <Checkbox
            label="Show connection labels"
            checked={selectedBlock.showConnectionLabels !== false} // Default to true if undefined
            onChange={(e) => updateBlock(selectedBlock.id, { showConnectionLabels: e.target.checked })}
          />
          <Checkbox
            label="Wires on top"
            checked={!!selectedBlock.wiresOnTop}
            onChange={(e) => updateBlock(selectedBlock.id, { wiresOnTop: e.target.checked })}
          />
          <Checkbox
            label="Lock position"
            checked={!!selectedBlock.locked}
            onChange={(e) => updateBlock(selectedBlock.id, { locked: e.target.checked })}
          />
        </div>

        {/* Size */}
        <RangeField
          label={`Width: ${selectedBlock.width}px`}
          min={40}
          max={300}
          step={10}
          value={selectedBlock.width}
          onChange={(v) => updateBlock(selectedBlock.id, { width: v })}
          style={fieldGap}
        />
        <RangeField
          label={`Height: ${selectedBlock.height}px`}
          min={40}
          max={300}
          step={10}
          value={selectedBlock.height}
          onChange={(v) => updateBlock(selectedBlock.id, { height: v })}
          style={{ marginBottom: 14 }}
        />

        {/* Label Position */}
        <div style={fieldGap}>
          <div style={{ marginBottom: 6, fontSize: 12, fontWeight: 500, color: theme.inkMuted, fontFamily: theme.fontMono }}>
            Label position
          </div>
          <div style={{ display: 'flex', gap: 10, marginBottom: 6 }}>
            <RangeField
              label={`X offset: ${selectedBlock.labelOffsetX || 0}`}
              min={-100}
              max={100}
              step={5}
              value={selectedBlock.labelOffsetX || 0}
              onChange={(v) => updateBlock(selectedBlock.id, { labelOffsetX: v })}
              style={{ flex: 1 }}
            />
            <RangeField
              label={`Y offset: ${selectedBlock.labelOffsetY || 0}`}
              min={-100}
              max={100}
              step={5}
              value={selectedBlock.labelOffsetY || 0}
              onChange={(v) => updateBlock(selectedBlock.id, { labelOffsetY: v })}
              style={{ flex: 1 }}
            />
          </div>
          <RangeField
            label={`Rotation: ${selectedBlock.labelRotation || 0}deg`}
            min={0}
            max={360}
            step={15}
            value={selectedBlock.labelRotation || 0}
            onChange={(v) => updateBlock(selectedBlock.id, { labelRotation: v })}
          />
          <Button
            size="sm"
            style={{ width: '100%', marginTop: 8 }}
            onClick={() => updateBlock(selectedBlock.id, { labelOffsetX: 0, labelOffsetY: 0, labelRotation: 0 })}
          >
            Reset label position
          </Button>
        </div>

        <Button
          size="sm"
          variant="danger"
          style={{ width: '100%' }}
          onClick={() => removeBlock(selectedBlock.id)}
        >
          <TrashIcon size={14} /> Delete block
        </Button>
      </div>

      {/* Connection Points */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h4 style={sectionTitle}>
            Points ({selectedBlock.connectionPoints.length})
          </h4>
          <div style={{ display: 'flex', gap: 6 }}>
            <Button size="sm" variant="outline" onClick={handleAddConnectionPoint}>
              <PlusIcon size={14} /> Add
            </Button>
            <Button
              size="sm"
              variant={placementMode ? 'danger' : 'secondary'}
              onClick={() => {
                if (placementMode) {
                  stopPlacement();
                } else {
                  startPlacement(selectedBlock.id);
                }
              }}
              title={placementMode ? 'Exit placement mode (ESC)' : 'Click on block to place connection points'}
            >
              {placementMode ? 'Done' : 'Place'}
            </Button>
          </div>
        </div>

        {selectedBlock.connectionPoints.map(point => (
          <PointRow
            key={point.id}
            label={point.label}
            color={point.color}
            selected={selectedPointId === point.id}
            onSelect={() => {
              if (selectedBlockId) {
                selectPoint(selectedBlockId, point.id);
              }
              setEditingPoint({ ...point });
            }}
            onRemove={() => handleRemoveConnectionPoint(point.id)}
          />
        ))}
      </div>

      {/* Edit Point */}
      {editingPoint && selectedPointId && selectedBlockId && (
        <div style={{ ...panelStyle, border: `1px solid ${theme.accent}` }}>
          <h4 style={{ ...sectionTitle, margin: '0 0 10px 0', color: theme.accent }}>Edit point</h4>

          <TextInput
            controlSize="sm"
            type="text"
            aria-label="Point label"
            placeholder="Label"
            value={editingPoint.label}
            onChange={(e) => {
              const val = e.target.value;
              setEditingPoint({ ...editingPoint, label: val });
              updateConnectionPoint(selectedBlockId, selectedPointId, { label: val });
            }}
            style={{ marginBottom: 8 }}
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
            <TextInput
              controlSize="sm"
              type="number"
              aria-label="Point X"
              placeholder="X"
              value={Math.round(editingPoint.x)}
              onChange={(e) => {
                const val = Number(e.target.value);
                setEditingPoint({ ...editingPoint, x: val });
                updateConnectionPoint(selectedBlockId, selectedPointId, { x: val });
              }}
            />
            <TextInput
              controlSize="sm"
              type="number"
              aria-label="Point Y"
              placeholder="Y"
              value={Math.round(editingPoint.y)}
              onChange={(e) => {
                const val = Number(e.target.value);
                setEditingPoint({ ...editingPoint, y: val });
                updateConnectionPoint(selectedBlockId, selectedPointId, { y: val });
              }}
            />
          </div>

          <TextInput
            controlSize="sm"
            type="color"
            aria-label="Point color"
            value={editingPoint.color}
            onChange={(e) => {
              const val = e.target.value;
              setEditingPoint({ ...editingPoint, color: val });
              updateConnectionPoint(selectedBlockId, selectedPointId, { color: val });
            }}
            style={{ width: '100%', marginBottom: 8 }}
          />

          <SelectInput
            controlSize="sm"
            aria-label="Point shape"
            value={editingPoint.shape || 'circle'}
            onChange={(e) => {
              const val = e.target.value as 'circle' | 'rectangle' | 'blade' | 'ring' | 'spade';
              setEditingPoint({ ...editingPoint, shape: val });
              updateConnectionPoint(selectedBlockId, selectedPointId, { shape: val });
            }}
          >
            <option value="circle">Circle</option>
            <option value="rectangle">Rectangle</option>
            <option value="blade">Blade</option>
            <option value="ring">Ring</option>
            <option value="spade">Spade</option>
          </SelectInput>
        </div>
      )}
    </>
  );
};

/** One connection point in the list: a selectable row with a remove button. */
const PointRow: React.FC<{
  label: string;
  color: string;
  selected: boolean;
  onSelect: () => void;
  onRemove: () => void;
}> = ({ label, color, selected, onSelect, onRemove }) => (
  <div
    onClick={onSelect}
    style={{
      background: selected ? theme.surface3 : theme.surface2,
      padding: '4px 4px 4px 8px',
      borderRadius: theme.radiusControl,
      marginBottom: 4,
      border: `1px solid ${selected ? theme.accent : theme.line}`,
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      {/* The pin's own colour: diagram data */}
      <div style={{ width: 10, height: 10, borderRadius: '50%', background: color, border: `2px solid ${theme.ink}` }} />
      <span style={{ color: theme.ink, fontSize: 11, fontWeight: 600 }}>{label}</span>
    </div>
    <IconButton
      label={`Remove point ${label}`}
      variant="danger"
      size="sm"
      onClick={(e) => {
        e.stopPropagation();
        onRemove();
      }}
    >
      <XIcon size={14} />
    </IconButton>
  </div>
);

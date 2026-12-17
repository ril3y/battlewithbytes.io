import React, { useState, useEffect, useRef } from 'react';
import type { BlockShape } from '../../lib/core/types';
import { DEFAULT_BLOCK_DATA } from '../../lib/core/constants';
import { Button, Field, Modal, SelectInput, TextInput } from './primitives';

export interface BlockData {
  label: string;
  color: string;
  shape: BlockShape;
  width: number;
  height: number;
}

interface BlockCreationModalProps {
  showModal: boolean;
  onClose: () => void;
  onCreate: (data: BlockData) => void;
}

const defaults = (): BlockData => ({
  label: DEFAULT_BLOCK_DATA.label,
  color: DEFAULT_BLOCK_DATA.color,
  shape: DEFAULT_BLOCK_DATA.shape,
  width: DEFAULT_BLOCK_DATA.width,
  height: DEFAULT_BLOCK_DATA.height,
});

export const BlockCreationModal: React.FC<BlockCreationModalProps> = ({
  showModal,
  onClose,
  onCreate
}) => {
  // Manage internal state - reset when modal opens
  const [data, setData] = useState<BlockData>(defaults);
  const labelRef = useRef<HTMLInputElement>(null);

  // Reset state when modal opens
  useEffect(() => {
    if (showModal) setData(defaults());
  }, [showModal]);

  return (
    <Modal
      open={showModal}
      onClose={onClose}
      title="Create new block"
      size="sm"
      initialFocusRef={labelRef}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={() => onCreate(data)}>
            Create block
          </Button>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Field label="Label">
          <TextInput
            ref={labelRef}
            type="text"
            value={data.label}
            onChange={(e) => setData({ ...data, label: e.target.value })}
          />
        </Field>

        <Field label="Color">
          <TextInput
            type="color"
            value={data.color}
            onChange={(e) => setData({ ...data, color: e.target.value })}
          />
        </Field>

        <Field label="Shape">
          <SelectInput
            value={data.shape}
            onChange={(e) => setData({ ...data, shape: e.target.value as BlockShape })}
          >
            <option value="rounded">Rounded rectangle</option>
            <option value="rectangle">Rectangle</option>
            <option value="circle">Circle</option>
            <option value="hexagon">Hexagon</option>
          </SelectInput>
        </Field>

        <div style={{ display: 'flex', gap: 10 }}>
          <Field label="Width" style={{ flex: 1 }}>
            <TextInput
              type="number"
              value={data.width}
              onChange={(e) => setData({ ...data, width: parseInt(e.target.value) || 100 })}
            />
          </Field>
          <Field label="Height" style={{ flex: 1 }}>
            <TextInput
              type="number"
              value={data.height}
              onChange={(e) => setData({ ...data, height: parseInt(e.target.value) || 80 })}
            />
          </Field>
        </div>
      </div>
    </Modal>
  );
};

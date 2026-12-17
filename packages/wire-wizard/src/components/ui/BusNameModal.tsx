import React, { useRef } from 'react';
import { Button, Field, Modal, TextInput } from './primitives';

interface BusNameModalProps {
  editingBusName: {
    busGroupId: string;
    currentName: string;
  } | null;
  onClose: () => void;
  onSave: (busGroupId: string, name: string) => void;
  onNameChange: (name: string) => void;
}

export const BusNameModal: React.FC<BusNameModalProps> = ({
  editingBusName,
  onClose,
  onSave,
  onNameChange
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  if (!editingBusName) return null;

  const save = () => onSave(editingBusName.busGroupId, editingBusName.currentName);

  return (
    <Modal
      open
      onClose={onClose}
      title="Edit bus name"
      size="sm"
      initialFocusRef={inputRef}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save}>
            Save
          </Button>
        </>
      }
    >
      <Field label="Bus name">
        <TextInput
          ref={inputRef}
          type="text"
          value={editingBusName.currentName}
          onChange={(e) => onNameChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') save();
          }}
        />
      </Field>
    </Modal>
  );
};

import React from 'react';
import { IconButton, PlusIcon } from './primitives';

interface FloatingAddButtonProps {
  onClick: () => void;
}

export const FloatingAddButton: React.FC<FloatingAddButtonProps> = ({ onClick }) => (
  <IconButton
    label="Add block"
    variant="secondary"
    size="md"
    onClick={onClick}
    style={{
      // Anchored to the canvas, not the viewport, so a host footer below
      // the editor does not sit under it.
      position: 'absolute',
      bottom: 24,
      right: 24,
      zIndex: 1000,
    }}
  >
    <PlusIcon size={18} />
  </IconButton>
);

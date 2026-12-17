import { renderHook } from '@testing-library/react';
import { fireEvent } from '@testing-library/dom';
import { useKeyboardShortcuts } from '../useKeyboardShortcuts';
import type { Wire } from '../../core/types';

function setup(suspended: boolean) {
  const wires: Wire[] = [{ id: 'cable', color: '#000', bendPoints: [] }];
  const setWires = jest.fn();
  const onEscape = jest.fn();
  renderHook(() =>
    useKeyboardShortcuts({
      selectedBlockId: null, selectedBlockIds: [], selectedPointId: null, selectedBlockLabelId: null,
      selectedWireId: 'cable', selectedWireIds: [], selectedWireLabelId: null,
      blocks: [], wires, setBlocks: jest.fn(), setWires, saveToHistory: jest.fn(),
      undo: jest.fn(), redo: jest.fn(), onEscape, clearSelection: jest.fn(), suspended,
    }),
  );
  return { setWires, onEscape };
}

describe('useKeyboardShortcuts', () => {
  it('deletes the selected wire on Delete', () => {
    const { setWires } = setup(false);
    fireEvent.keyDown(window, { key: 'Delete' });
    expect(setWires).toHaveBeenCalledWith([]);
  });

  it('does nothing while a dialog owns the keyboard', () => {
    const { setWires, onEscape } = setup(true);
    fireEvent.keyDown(window, { key: 'Delete' });
    fireEvent.keyDown(window, { key: 'Backspace' });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(setWires).not.toHaveBeenCalled();
    expect(onEscape).not.toHaveBeenCalled();
  });
});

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

  it('ignores keys pressed inside an open dialog', () => {
    const { setWires, onEscape } = setup(false);
    const dialog = document.createElement('dialog');
    dialog.setAttribute('open', '');
    const button = document.createElement('button');
    dialog.appendChild(button);
    document.body.appendChild(dialog);
    fireEvent.keyDown(button, { key: 'Delete' });
    fireEvent.keyDown(button, { key: 'Escape' });
    expect(setWires).not.toHaveBeenCalled();
    expect(onEscape).not.toHaveBeenCalled();
    dialog.remove();
  });

  describe('keys typed into a field', () => {
    function withBlockSelected() {
      const setBlocks = jest.fn();
      const undo = jest.fn();
      const onEscape = jest.fn();
      renderHook(() =>
        useKeyboardShortcuts({
          selectedBlockId: 'b', selectedBlockIds: ['b'], selectedPointId: null, selectedBlockLabelId: null,
          selectedWireId: null, selectedWireIds: [], selectedWireLabelId: null,
          blocks: [{ id: 'b', x: 0, y: 0, width: 10, height: 10, label: 'b', color: '#000', shape: 'rectangle', connectionPoints: [] }],
          wires: [], setBlocks, setWires: jest.fn(), saveToHistory: jest.fn(),
          undo, redo: jest.fn(), onEscape, clearSelection: jest.fn(),
        }),
      );
      return { setBlocks, undo, onEscape };
    }

    function press(el: Element) {
      fireEvent.keyDown(el, { key: 'Backspace' });
      fireEvent.keyDown(el, { key: 'z', ctrlKey: true });
      fireEvent.keyDown(el, { key: 'Escape' });
    }

    it.each([
      ['a number input', () => Object.assign(document.createElement('input'), { type: 'number' })],
      ['a select', () => document.createElement('select')],
      ['a textarea', () => document.createElement('textarea')],
      ['a checkbox', () => Object.assign(document.createElement('input'), { type: 'checkbox' })],
      ['a contenteditable element', () => {
        const div = document.createElement('div');
        div.setAttribute('contenteditable', 'true');
        return div;
      }],
    ])('leaves %s alone, and works again once it is gone', (_name, make) => {
      const { setBlocks, undo, onEscape } = withBlockSelected();
      const el = make();
      document.body.appendChild(el);
      (el as HTMLElement).focus();
      press(el);
      expect(setBlocks).not.toHaveBeenCalled();
      expect(undo).not.toHaveBeenCalled();
      expect(onEscape).not.toHaveBeenCalled();

      (el as HTMLElement).blur();
      el.remove();
      fireEvent.keyDown(document.body, { key: 'Backspace' });
      fireEvent.keyDown(document.body, { key: 'Escape' });
      expect(setBlocks).toHaveBeenCalledWith([]);
      expect(onEscape).toHaveBeenCalledTimes(1);
    });

    it('ignores a key something else already handled', () => {
      const { setBlocks } = withBlockSelected();
      const handled = (e: KeyboardEvent) => e.preventDefault();
      document.addEventListener('keydown', handled);
      fireEvent.keyDown(document.body, { key: 'Backspace' });
      document.removeEventListener('keydown', handled);
      expect(setBlocks).not.toHaveBeenCalled();
    });
  });
});

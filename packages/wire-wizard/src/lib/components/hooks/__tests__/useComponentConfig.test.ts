import { renderHook, act } from '@testing-library/react';
import { useComponentConfig } from '../useComponentConfig';
import type { Block, Wire } from '../../../core/types';

const block: Block = {
  id: 'b1', x: 0, y: 0, width: 100, height: 60, label: 'Relay', color: '#fff', shape: 'rectangle',
  componentType: 'relay', componentConfig: {},
  connectionPoints: [{ id: 'p30', x: 0, y: 0, label: '30', color: '#f00' }],
};
const wire: Wire = { id: 'w1', color: '#f00', bendPoints: [], fromBlockId: 'b1', fromPointId: 'p30', toJunctionX: 5, toJunctionY: 5 };

beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => {}));
afterEach(() => jest.restoreAllMocks());

function setup() {
  const props = {
    blocks: [block], wires: [wire],
    setBlocks: jest.fn(), setWires: jest.fn(), setSelectedBlockId: jest.fn(), saveToHistory: jest.fn(),
    pan: { x: 0, y: 0 }, zoom: 1, GRID_SIZE: 10,
  };
  const { result } = renderHook(() => useComponentConfig(props));
  act(() => result.current.handleConfigureBlock('b1'));
  return { props, result };
}

describe('useComponentConfig.handleConfigConfirm', () => {
  it('leaves a wired block untouched when the component failed to generate', () => {
    const { props, result } = setup();
    // What the modal passes after a generation failure: no points, no dimensions.
    act(() => result.current.handleConfigConfirm({}, [], undefined));
    expect(props.setBlocks).not.toHaveBeenCalled();
    expect(props.setWires).not.toHaveBeenCalled();
    expect(props.saveToHistory).not.toHaveBeenCalled();
    expect(result.current.componentToConfig).toBeNull();
  });

  it('applies a successful edit', () => {
    const { props, result } = setup();
    const points = [{ id: 'p30', x: 1, y: 1, label: '30', color: '#f00' }];
    act(() => result.current.handleConfigConfirm({}, points, { width: 120, height: 80 }));
    expect(props.setBlocks).toHaveBeenCalledTimes(1);
    expect(props.setWires).not.toHaveBeenCalled(); // p30 still exists, wire kept
  });

  it('asks before removing wires, and changes nothing if the user declines', () => {
    const { props, result } = setup();
    const confirm = jest.spyOn(window, 'confirm').mockReturnValue(false);
    const points = [{ id: 'other', x: 1, y: 1, label: '87', color: '#f00' }];
    let applied: boolean | void;
    act(() => { applied = result.current.handleConfigConfirm({}, points, { width: 120, height: 80 }); });
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(confirm.mock.calls[0][0]).toMatch(/remove 1 wire /);
    expect(applied!).toBe(false);
    expect(props.setBlocks).not.toHaveBeenCalled();
    expect(props.setWires).not.toHaveBeenCalled();
    expect(result.current.componentToConfig).not.toBeNull(); // dialog stays open
  });

  it('removes the wires when the user agrees', () => {
    const { props, result } = setup();
    jest.spyOn(window, 'confirm').mockReturnValue(true);
    const points = [{ id: 'other', x: 1, y: 1, label: '87', color: '#f00' }];
    act(() => { result.current.handleConfigConfirm({}, points, { width: 120, height: 80 }); });
    expect(props.setWires).toHaveBeenCalledWith([]);
    expect(props.setBlocks).toHaveBeenCalledTimes(1);
  });
});

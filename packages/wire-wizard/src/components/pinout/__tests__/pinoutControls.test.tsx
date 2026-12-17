import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { ConductorList } from '../ConductorList';
import { LayoutControls } from '../LayoutControls';
import { parseDiagram } from '../../../lib/core/validateDiagram';

describe('ConductorList net name', () => {
  function setup() {
    const onUpdate = jest.fn();
    render(
      <ConductorList
        conductors={[{ id: 'c1', fromInternalPinId: 'a', toInternalPinId: 'b', netName: 'OLD' }]}
        leftPinMap={new Map()} rightPinMap={new Map()} fromIsLeft
        focusedConductorId="c1" onFocus={jest.fn()} onUpdate={onUpdate} onRemove={jest.fn()}
      />,
    );
    return { onUpdate, input: screen.getByDisplayValue('OLD') as HTMLInputElement };
  }

  it('commits once, on blur, not per keystroke', () => {
    const { onUpdate, input } = setup();
    fireEvent.change(input, { target: { value: 'A' } });
    fireEvent.change(input, { target: { value: 'AB' } });
    expect(onUpdate).not.toHaveBeenCalled();
    fireEvent.blur(input);
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate).toHaveBeenCalledWith('c1', { netName: 'AB' });
  });

  it('an emptied box is an explicit clear', () => {
    const { onUpdate, input } = setup();
    fireEvent.change(input, { target: { value: '  ' } });
    fireEvent.blur(input);
    expect(onUpdate).toHaveBeenCalledWith('c1', { netName: undefined });
    expect('netName' in onUpdate.mock.calls[0][1]).toBe(true);
  });
});

describe('LayoutControls', () => {
  it('changing numbering with nothing stored keeps the shape the view shows', () => {
    const onChange = jest.fn();
    render(<LayoutControls pinCount={6} pinout={undefined} onChange={onChange} />);
    const numbering = screen.getAllByRole('combobox').find((s) => [...(s as HTMLSelectElement).options].some((o) => o.value === 'sequential'))!;
    fireEvent.change(numbering, { target: { value: 'sequential' } });
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ shape: 'rectangle', rows: 6, cols: 1, numberingMode: 'sequential' }));
  });

  it.each([0, 1, 7])('emits a layout the validator accepts for %i pins', (pinCount) => {
    const onChange = jest.fn();
    render(<LayoutControls pinCount={pinCount} pinout={undefined} onChange={onChange} />);
    const rows = screen.getByTitle('Rows');
    fireEvent.change(rows, { target: { value: '' } });
    const pinout = onChange.mock.calls[0][0];
    expect(pinout.rows).toBeGreaterThanOrEqual(1);
    expect(pinout.cols).toBeGreaterThanOrEqual(1);
    const block = { id: 'b', x: 0, y: 0, width: 1, height: 1, label: 'b', color: '#000', shape: 'rectangle', connectionPoints: [], pinout };
    expect(() => parseDiagram({ version: '1.0', blocks: [block], wires: [] })).not.toThrow();
  });
});

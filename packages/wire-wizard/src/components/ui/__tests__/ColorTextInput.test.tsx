import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { ColorTextInput } from '../Sidebar/BlockEditor';

function setup(value = '#123456') {
  const onCommit = jest.fn();
  render(<ColorTextInput value={value} onCommit={onCommit} style={{}} />);
  return { onCommit, input: screen.getByRole('textbox') as HTMLInputElement };
}

describe('ColorTextInput', () => {
  it('does not commit while typing, even when a prefix is a valid color', () => {
    const { onCommit, input } = setup();
    for (const partial of ['b', 'bl', 'blu', 'blue', '#1', '#12', '#123', '#1234']) {
      fireEvent.change(input, { target: { value: partial } });
    }
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('commits a complete valid color on blur or Enter', () => {
    const { onCommit, input } = setup();
    fireEvent.change(input, { target: { value: 'blue' } });
    fireEvent.blur(input);
    expect(onCommit).toHaveBeenLastCalledWith('blue');
    fireEvent.change(input, { target: { value: ' #abcdef ' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onCommit).toHaveBeenLastCalledWith('#abcdef');
  });

  it('reverts an incomplete or unknown value on blur', () => {
    const { onCommit, input } = setup('#123456');
    fireEvent.change(input, { target: { value: 'blu' } });
    expect(input.getAttribute('aria-invalid')).toBe('true');
    fireEvent.blur(input);
    expect(onCommit).not.toHaveBeenCalled();
    expect(input.value).toBe('#123456');
  });
});

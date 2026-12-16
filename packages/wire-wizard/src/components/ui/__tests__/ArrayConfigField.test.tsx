import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { ArrayConfigField } from '../ArrayConfigField';
import type { ConfigField } from '../../../lib/component-library';

const field: ConfigField = {
  type: 'array', label: 'Ratings', default: [10],
  items: { type: 'number', label: 'A', default: 10, min: 1, max: 120 },
};

describe('ArrayConfigField', () => {
  it('renders at most the generator limit of rows for an oversized import', () => {
    render(<ArrayConfigField fieldName="r" fieldSchema={field} value={Array(5000).fill(10)} onChange={() => {}} />);
    expect(screen.getAllByText(/^\d+\.$/)).toHaveLength(64);
  });

  it('will not add rows past the limit', () => {
    const onChange = jest.fn();
    render(<ArrayConfigField fieldName="r" fieldSchema={field} value={Array(64).fill(10)} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: /add/i }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('caps a synced length at the limit', () => {
    const onChange = jest.fn();
    render(<ArrayConfigField fieldName="r" fieldSchema={field} value={[]} onChange={onChange} syncValue={1e9} />);
    expect(onChange).toHaveBeenCalledWith(Array(64).fill(10));
  });
});

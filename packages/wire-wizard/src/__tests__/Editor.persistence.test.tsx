import React from 'react';
import { render, screen, act } from '@testing-library/react';
import { WireWizardEditor } from '../Editor';

beforeEach(() => {
  localStorage.clear();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

describe('WireWizardEditor autosave warning', () => {
  it('shows no warning when autosave works', () => {
    render(<WireWizardEditor storageKey="ww-editor-ok" fullScreen={false} />);
    expect(screen.queryByText(/autosave/i)).toBeNull();
  });

  it('tells the user to export when storage is unavailable', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    render(<WireWizardEditor storageKey="ww-editor-blocked" fullScreen={false} />);
    const alert = screen.getAllByRole('alert').find((el) => /autosave/i.test(el.textContent ?? ''));
    expect(alert?.textContent).toMatch(/Autosave is off: browser storage is unavailable.*Use Export/);
  });
});

const stored = (label: string) => JSON.stringify({
  version: '1.0', wires: [], busGroups: {},
  blocks: [{ id: label, x: 0, y: 0, width: 100, height: 50, label, color: '#123456', shape: 'rectangle', connectionPoints: [] }],
});

describe('WireWizardEditor onChange', () => {
  it('only reports hydrated diagrams, including across a storage key switch', () => {
    localStorage.setItem('ww-A', stored('A'));
    localStorage.setItem('ww-B', stored('B'));
    const seen: string[] = [];
    const onChange = (d: { blocks: { label: string }[] }) => seen.push(d.blocks.map((b) => b.label).join(',') || '(empty)');
    const empty = { blocks: [], wires: [] };
    const view = render(<WireWizardEditor storageKey="ww-A" initialDiagram={empty} onChange={onChange} fullScreen={false} />);
    act(() => {
      view.rerender(<WireWizardEditor storageKey="ww-B" initialDiagram={empty} onChange={onChange} fullScreen={false} />);
    });
    expect(seen).toEqual(['A', 'B']);
  });
});

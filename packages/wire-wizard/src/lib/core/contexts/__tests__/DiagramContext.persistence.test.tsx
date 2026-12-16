import React, { useEffect } from 'react';
import { render, act } from '@testing-library/react';
import { DiagramProvider, useDiagram, type PersistenceStatus } from '../DiagramContext';

const KEY = 'ww-persist-test';

const GOOD = {
  version: '1.0',
  wires: [],
  busGroups: {},
  blocks: [{ id: 'b1', x: 0, y: 0, width: 100, height: 50, label: 'Mine', color: '#123456', shape: 'rectangle', connectionPoints: [] }],
};

type Api = ReturnType<typeof useDiagram>;
let api: Api;
function Probe() {
  api = useDiagram();
  return null;
}

let statuses: PersistenceStatus[] = [];
function StatusProbe() {
  const { persistence } = useDiagram();
  useEffect(() => { statuses.push(persistence); }, [persistence]);
  return null;
}

beforeEach(() => {
  localStorage.clear();
  statuses = [];
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

function mount(key = KEY) {
  return render(<DiagramProvider storageKey={key}><Probe /><StatusProbe /></DiagramProvider>);
}

describe('autosave never stores a diagram the loader would reject', () => {
  it('keeps the last valid save when an edit makes the diagram invalid, and reloads it', () => {
    localStorage.setItem(KEY, JSON.stringify(GOOD));
    const first = mount();

    act(() => api.updateBlock('b1', { label: 'Edited' }));
    expect(JSON.parse(localStorage.getItem(KEY)!).blocks[0].label).toBe('Edited');

    // What clearing a numeric field used to produce.
    act(() => api.updateBlock('b1', { width: NaN }));
    expect(JSON.parse(localStorage.getItem(KEY)!).blocks[0].width).toBe(100);
    expect(api.persistence).toMatchObject({ state: 'invalid' });

    first.unmount();
    mount();
    // Reload gets the user's last valid diagram, not the defaults.
    expect(api.blocks.map((b) => b.label)).toEqual(['Edited']);
    expect(localStorage.getItem(KEY + ':rejected')).toBeNull();
  });

  it('reports ok again once the diagram is valid', () => {
    localStorage.setItem(KEY, JSON.stringify(GOOD));
    mount();
    act(() => api.updateBlock('b1', { color: 'url(https://example.invalid/x)' }));
    expect(api.persistence.state).toBe('invalid');
    act(() => api.updateBlock('b1', { color: '#abcdef' }));
    expect(api.persistence.state).toBe('ok');
    expect(JSON.parse(localStorage.getItem(KEY)!).blocks[0].color).toBe('#abcdef');
  });
});

describe('storage key is bound at mount', () => {
  it('does not write a different key passed on rerender', () => {
    const other = JSON.stringify({ ...GOOD, blocks: [{ ...GOOD.blocks[0], label: 'Other' }] });
    localStorage.setItem('ww-other', other);
    const view = mount(KEY);
    view.rerender(<DiagramProvider storageKey="ww-other"><Probe /><StatusProbe /></DiagramProvider>);
    act(() => api.updateBlock(api.blocks[0].id, { label: 'Changed' }));
    expect(localStorage.getItem('ww-other')).toBe(other);
    expect(JSON.parse(localStorage.getItem(KEY)!).blocks[0].label).toBe('Changed');
  });
});

describe('unavailable storage', () => {
  it('reports blocked and never writes', () => {
    const getItem = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    const setItem = jest.spyOn(Storage.prototype, 'setItem');
    mount();
    expect(getItem).toHaveBeenCalled();
    expect(api.persistence).toMatchObject({ state: 'blocked' });
    act(() => api.updateBlock(api.blocks[0].id, { label: 'x' }));
    expect(setItem).not.toHaveBeenCalled();
  });

  it('reports a failed save (quota) as failing', () => {
    localStorage.setItem(KEY, JSON.stringify(GOOD));
    mount();
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });
    act(() => api.updateBlock('b1', { label: 'y' }));
    expect(api.persistence).toMatchObject({ state: 'failing', reason: expect.stringMatching(/could not save/) });
  });
});

describe('loading replaces the initial diagram entirely', () => {
  it('does not carry initialData bus groups into a stored diagram that has none', () => {
    const { busGroups: _omit, ...withoutBusGroups } = GOOD;
    localStorage.setItem(KEY, JSON.stringify(withoutBusGroups));
    render(
      <DiagramProvider storageKey={KEY} initialData={{ blocks: [], wires: [], busGroups: { demo: { name: 'Demo' } } }}>
        <Probe />
      </DiagramProvider>,
    );
    expect(api.busGroups).toEqual({});
    expect(JSON.parse(localStorage.getItem(KEY)!).busGroups).toEqual({});
  });
});

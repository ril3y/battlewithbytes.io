import React from 'react';
import { render, act } from '@testing-library/react';
import { DiagramProvider, useDiagram } from '../DiagramContext';

let api: ReturnType<typeof useDiagram>;
const Probe = () => { api = useDiagram(); return null; };

it('remembers which fields the user edited on a generated pin', () => {
  const blocks = [{
    id: 'b', x: 0, y: 0, width: 10, height: 10, label: 'b', color: '#000', shape: 'rectangle' as const,
    connectionPoints: [
      { id: 'gen', x: 0, y: 0, label: 'A', color: '#fff', isGenerated: true, generatorId: 'a' },
      { id: 'manual', x: 0, y: 0, label: 'M', color: '#fff' },
    ],
  }];
  render(<DiagramProvider initialData={{ blocks, wires: [] }}><Probe /></DiagramProvider>);
  act(() => api.updateConnectionPoint('b', 'gen', { label: 'Mine' }));
  act(() => api.updateConnectionPoint('b', 'gen', { voltage: 12, x: 20 }));
  act(() => api.updateConnectionPoint('b', 'manual', { label: 'Other' }));
  const [gen, manual] = api.blocks[0].connectionPoints;
  expect(gen).toMatchObject({ label: 'Mine', voltage: 12, overrides: ['label', 'voltage'] });
  expect(manual.overrides).toBeUndefined();
});

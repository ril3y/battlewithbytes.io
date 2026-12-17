import React from 'react';
import { render, fireEvent } from '@testing-library/react';
import { WireWizardViewer } from '../Viewer';

const diagram = {
  version: '1.0',
  wires: [],
  busGroups: {},
  blocks: [
    {
      id: 'b1', x: 40, y: 40, width: 100, height: 60, label: 'Relay', color: '#123456', shape: 'rectangle',
      componentType: 'relay', componentConfig: {}, connectionPoints: [],
    },
  ],
};

describe('WireWizardViewer is read-only', () => {
  beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => {}));
  afterEach(() => jest.restoreAllMocks());

  it('opens nothing on double-click or context menu', () => {
    const { container } = render(<WireWizardViewer diagram={diagram} />);
    const shapes = container.querySelectorAll('svg g rect, svg g path, svg g text, svg g circle');
    expect(shapes.length).toBeGreaterThan(0);
    shapes.forEach((el) => {
      fireEvent.doubleClick(el);
      fireEvent.contextMenu(el);
    });
    expect(document.querySelector('dialog[open]')).toBeNull();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(container.querySelector('input')).toBeNull();
    expect(container.querySelector('[role="menu"]')).toBeNull();
  });

  it('leaves host keyboard shortcuts such as Ctrl+Z alone', () => {
    render(<WireWizardViewer diagram={diagram} />);
    const notPrevented = fireEvent.keyDown(document.body, { key: 'z', ctrlKey: true });
    expect(notPrevented).toBe(true);
  });
});

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { ComponentConfigModal } from '../ComponentConfigModal';
import * as library from '../../../lib/component-library';

jest.mock('../../../lib/component-library', () => {
  const actual = jest.requireActual('../../../lib/component-library');
  return { ...actual, generateComponent: jest.fn(actual.generateComponent) };
});

const { getComponent } = library;

const relay = getComponent('relay')!;

function defaults(): Record<string, unknown> {
  return Object.fromEntries(Object.entries(relay.metadata.config).map(([k, f]) => [k, f.default]));
}

beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => {}));
afterEach(() => {
  jest.restoreAllMocks();
  // Put the real generator back so tests do not depend on order.
  (library.generateComponent as jest.Mock).mockImplementation(
    jest.requireActual('../../../lib/component-library').generateComponent,
  );
});

function renderModal(initialConfig: Record<string, unknown>, onConfirm = jest.fn()) {
  render(
    <ComponentConfigModal
      component={relay}
      isOpen
      onClose={() => {}}
      onConfirm={onConfirm}
      initialConfig={initialConfig}
      existingConnectionPoints={[{ id: 'p30', x: 0, y: 0, label: '30', color: '#f00' }]}
    />,
  );
  return { onConfirm, confirm: screen.getByRole('button', { name: /confirm|add|save|apply|update/i }) };
}

describe('ComponentConfigModal', () => {
  it('confirms a config that renders', () => {
    const { onConfirm, confirm } = renderModal(defaults());
    expect((confirm as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(confirm);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    const points = onConfirm.mock.calls[0][1];
    expect(points.length).toBeGreaterThan(0);
  });

  it('will not confirm a config whose component fails to render', () => {
    // E.g. the sanitizer refusing malformed output. Confirming would replace
    // every terminal with [] and delete the block's wires.
    (library.generateComponent as jest.Mock).mockImplementation(() => {
      throw new Error('Component produced SVG that is not well-formed');
    });
    const { onConfirm, confirm } = renderModal(defaults());
    expect(screen.getByRole('alert').textContent).toMatch(/cannot render this configuration/i);
    expect((confirm as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(confirm);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { ComponentConfigModal } from '../ComponentConfigModal';
import { getComponent } from '../../../lib/component-library';
import type { Block, ConnectionPoint } from '../../../lib/core/types';

// Real library, real saved blocks: the two hub motors in the bundled demo were
// saved before `scale` existed and are mirrored.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const demo = require('../../../../../../apps/web/src/app/tools/wire-wizard/demo-diagram.json') as { blocks: Block[] };
const motors = demo.blocks.filter((b) => b.componentType === 'hub-motor');

describe('ComponentConfigModal with saved demo blocks', () => {
  it.each(motors.map((m) => [m.label, m] as const))('%s can be updated without editing anything', (_label, motor) => {
    expect(motor.componentConfig && 'scale' in motor.componentConfig).toBeFalsy();
    const onConfirm = jest.fn();
    render(
      <ComponentConfigModal
        component={getComponent('hub-motor')!}
        isOpen
        onClose={jest.fn()}
        onConfirm={onConfirm}
        initialConfig={motor.componentConfig ?? {}}
        initialName={motor.label}
        existingConnectionPoints={motor.connectionPoints}
        existingFlip={{ flipH: motor.flipH, flipV: motor.flipV }}
      />,
    );
    const button = screen.getByRole('button', { name: /update/i }) as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    fireEvent.click(button);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    const [config, points, dimensions] = onConfirm.mock.calls[0] as [Record<string, unknown>, ConnectionPoint[], { width: number; height: number }];
    expect(config.scale).toBe(1);
    expect(dimensions).toEqual({ width: motor.width, height: motor.height });
    // Mirrored block: every original terminal stays exactly where it was.
    for (const ep of motor.connectionPoints) {
      expect(points.find((p) => p.id === ep.id)).toMatchObject({ x: ep.x, y: ep.y });
    }
    expect(points.filter((p) => p.isBusPort).length).toBe(3);
  });
});

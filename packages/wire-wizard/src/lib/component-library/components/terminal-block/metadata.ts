import type { ComponentMetadata } from '../../types';

export const TERMINAL_BLOCK_METADATA: ComponentMetadata = {
  id: 'terminal-block',
  name: 'Terminal Block (Barrier Strip)',
  category: 'connector',
  description: 'Multi-position barrier-style terminal block with Phillips screws',
  tags: ['terminal', 'block', 'screw', 'barrier', 'strip', 'distribution', 'wire'],
  config: {
    positions: { type: 'number', label: 'Positions', default: 4, min: 2, max: 16, step: 1 },
    rows: {
      type: 'select',
      label: 'Rows',
      default: 2,
      options: [{ value: 1, label: '1 (single row)' }, { value: 2, label: '2 (dual row)' }],
      description: 'Single row or dual-row barrier block',
    },
    bodyColor: {
      type: 'color',
      label: 'Body Color',
      default: '#1a1a1a',
      description: 'Plastic body color',
    },
    screwColor: {
      type: 'color',
      label: 'Screw Color',
      default: '#cfd2d6',
      description: 'Screw / hardware color (silver, brass, etc.)',
    },
    showPositionNumbers: { type: 'boolean', label: 'Show Numbers', default: true },
  },
};

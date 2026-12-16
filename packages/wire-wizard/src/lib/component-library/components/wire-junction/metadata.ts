import type { ComponentMetadata } from '../../types';

export const WIRE_JUNCTION_METADATA: ComponentMetadata = {
  id: 'wire-junction',
  name: 'Wire Junction',
  category: 'distribution',
  description: 'Wire splice / junction point',
  tags: ['junction', 'splice', 'wire', 'connection', 'tap'],
  config: {
    type: { type: 'select', label: 'Type', default: 'T', options: [{ value: 'T', label: 'T-Junction' }, { value: 'Y', label: 'Y-Junction' }, { value: 'inline', label: 'Inline' }, { value: 'tap', label: 'Tap' }] },
    showSolder: { type: 'boolean', label: 'Show Solder', default: true },
  },
};

import type { ComponentMetadata } from '../../types';

export const TOGGLE_SWITCH_METADATA: ComponentMetadata = {
  id: 'toggle-switch',
  name: 'Toggle Switch',
  category: 'relays',
  description: 'Simple toggle switch',
  tags: ['switch', 'toggle', 'manual'],
  config: {
    leverColor: {
      type: 'color',
      label: 'Lever Color',
      default: '#d32f2f',
      description: 'Color of the toggle lever',
    },
  },
};

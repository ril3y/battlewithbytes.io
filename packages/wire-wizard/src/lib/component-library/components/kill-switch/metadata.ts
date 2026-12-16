import type { ComponentMetadata } from '../../types';

export const KILL_SWITCH_METADATA: ComponentMetadata = {
  id: 'kill-switch',
  name: 'Kill Switch / E-Stop',
  category: 'relays',
  description: 'Emergency stop mushroom button',
  tags: ['kill', 'estop', 'emergency', 'stop', 'mushroom', 'safety'],
  config: {
    type: { type: 'select', label: 'Type', default: 'NC', options: [{ value: 'NO', label: 'Normally Open' }, { value: 'NC', label: 'Normally Closed' }] },
    isEngaged: { type: 'boolean', label: 'Engaged', default: false },
    buttonColor: { type: 'color', label: 'Button Color', default: '#e74c3c' },
  },
};

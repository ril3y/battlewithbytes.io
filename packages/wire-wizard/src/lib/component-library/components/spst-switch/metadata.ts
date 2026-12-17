import type { ComponentMetadata } from '../../types';

export const SPST_SWITCH_METADATA: ComponentMetadata = {
  id: 'spst-switch',
  name: 'SPST Switch',
  category: 'relays',
  description: 'Generic single pole single throw switch',
  tags: ['switch', 'spst', 'toggle', 'single-pole'],
  config: {
    state: { type: 'select', label: 'State', default: 'open', options: [{ value: 'open', label: 'Open' }, { value: 'closed', label: 'Closed' }] },
    leverColor: { type: 'color', label: 'Lever Color', default: '#888888' },
  },
};

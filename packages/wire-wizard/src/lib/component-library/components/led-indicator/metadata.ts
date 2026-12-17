import type { ComponentMetadata } from '../../types';

export const LED_INDICATOR_METADATA: ComponentMetadata = {
  id: 'led-indicator',
  name: 'LED Indicator',
  category: 'lighting',
  description: 'Panel mount LED indicator light',
  tags: ['led', 'indicator', 'light', 'panel', 'status'],
  config: {
    color: { type: 'color', label: 'LED Color', default: '#2ecc71' },
    state: { type: 'select', label: 'State', default: 'off', options: [{ value: 'on', label: 'ON' }, { value: 'off', label: 'OFF' }] },
    size: { type: 'select', label: 'Size', default: 'medium', options: [{ value: 'small', label: 'Small' }, { value: 'medium', label: 'Medium' }, { value: 'large', label: 'Large' }] },
    shape: { type: 'select', label: 'Shape', default: 'round', options: [{ value: 'round', label: 'Round' }, { value: 'square', label: 'Square' }] },
  },
};

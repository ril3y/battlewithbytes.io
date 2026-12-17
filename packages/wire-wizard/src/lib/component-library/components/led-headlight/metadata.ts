import type { ComponentMetadata } from '../../types';

export const LED_HEADLIGHT_METADATA: ComponentMetadata = {
  id: 'led-headlight',
  name: 'LED Headlight',
  category: 'lighting',
  description: 'LED headlight with halo ring (4-wire)',
  tags: ['light', 'led', 'headlight', 'automotive', 'halo', 'drl'],
  config: {
    haloColor: {
      type: 'color',
      label: 'Halo Color',
      default: '#ff7700',
      description: 'Color of the LED halo ring',
    },
    ledCount: {
      type: 'number',
      label: 'LED Modules',
      default: 5,
      min: 3,
      max: 7,
      step: 1,
      description: 'Number of LED modules',
    },
  },
};

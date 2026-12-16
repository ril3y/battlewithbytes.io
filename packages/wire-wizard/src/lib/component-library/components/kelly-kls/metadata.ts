import type { ComponentMetadata } from '../../types';

export const KELLY_KLS_METADATA: ComponentMetadata = {
  id: 'kelly-kls',
  name: 'Kelly KLS Controller',
  category: 'motor-control',
  description: 'Kelly KLS motor controller with signal connectors',
  tags: ['motor', 'controller', 'kelly', 'kls', 'ev'],
  config: {
    voltage: {
      type: 'select',
      label: 'Voltage',
      default: 48,
      options: [
        { value: 24, label: '24V' },
        { value: 36, label: '36V' },
        { value: 48, label: '48V' },
        { value: 72, label: '72V' },
        { value: 96, label: '96V' },
      ],
      description: 'System voltage',
    },
    currentRating: {
      type: 'select',
      label: 'Current Rating',
      default: 200,
      options: [
        { value: 100, label: '100A' },
        { value: 150, label: '150A' },
        { value: 200, label: '200A' },
        { value: 350, label: '350A' },
        { value: 500, label: '500A' },
      ],
      description: 'Peak current rating',
    },
  },
};

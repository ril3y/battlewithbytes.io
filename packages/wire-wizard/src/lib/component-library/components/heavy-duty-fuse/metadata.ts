import type { ComponentMetadata } from '../../types';

export const HEAVY_DUTY_FUSE_METADATA: ComponentMetadata = {
  id: 'heavy-duty-fuse',
  name: 'High Current Fuse',
  category: 'protection',
  description: 'High amperage ANL-style fuse for main battery/inverter protection',
  tags: ['fuse', 'anl', 'high-current', 'protection', 'inverter', 'battery'],
  config: {
    amperage: {
      type: 'select',
      label: 'Amperage',
      default: 300,
      options: [
        { value: 80, label: '80A' },
        { value: 100, label: '100A' },
        { value: 150, label: '150A' },
        { value: 200, label: '200A' },
        { value: 250, label: '250A' },
        { value: 300, label: '300A' },
        { value: 400, label: '400A' },
        { value: 500, label: '500A' },
        { value: 600, label: '600A' },
        { value: 800, label: '800A' },
        { value: 1000, label: '1000A' }
      ],
      description: 'Fuse rating',
    },
  },
};

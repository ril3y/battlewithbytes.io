import type { ComponentMetadata } from '../../types';

export const DALY_BMS_METADATA: ComponentMetadata = {
  id: 'daly-bms',
  name: 'Daly Smart BMS',
  category: 'distribution',
  description: 'Daly Smart BMS with communication ports',
  tags: ['bms', 'battery', 'management', 'daly', 'smart', 'lithium'],
  config: {
    cellCount: {
      type: 'select',
      label: 'Cell Count',
      default: 4,
      options: [
        { value: 3, label: '3S' },
        { value: 4, label: '4S' },
        { value: 7, label: '7S' },
        { value: 8, label: '8S' },
        { value: 13, label: '13S' },
        { value: 16, label: '16S' },
      ],
      description: 'Number of battery cells in series',
    },
    currentRating: {
      type: 'select',
      label: 'Current Rating',
      default: 100,
      options: [
        { value: 50, label: '50A' },
        { value: 100, label: '100A' },
        { value: 150, label: '150A' },
        { value: 200, label: '200A' },
      ],
      description: 'Maximum current rating',
    },
  },
};

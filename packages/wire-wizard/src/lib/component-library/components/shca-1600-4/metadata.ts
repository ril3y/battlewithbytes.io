import type { ComponentMetadata } from '../../types';

export const SHCA_1600_4_METADATA: ComponentMetadata = {
  id: 'shca-1600-4',
  name: 'Sky High 1600.4',
  category: 'power',
  description: 'Sky High Car Audio SHCA-1600.4 4-channel amplifier (1600W RMS)',
  tags: ['amplifier', 'amp', 'sky-high', 'shca', '1600', '4-channel', 'car-audio'],
  config: {
    modelLabel: {
      type: 'string',
      label: 'Model Label',
      default: 'SHCA-1600.4',
    },
    showLogo: {
      type: 'boolean',
      label: 'Show Cross Logo',
      default: true,
    },
    showFanConnectors: {
      type: 'boolean',
      label: 'Show Fan Connectors',
      default: true,
    },
  },
};

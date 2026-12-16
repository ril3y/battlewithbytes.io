import type { ComponentMetadata } from '../../types';

export const RENOGY_MPPT_METADATA: ComponentMetadata = {
  id: 'renogy-mppt',
  name: 'Renogy Rover MPPT',
  category: 'solar',
  description: 'Renogy Rover MPPT Solar Charge Controller',
  tags: ['solar', 'mppt', 'charger', 'renogy', 'rover'],
  config: {
    amperage: {
      type: 'select',
      label: 'Amperage',
      default: 10,
      options: [
        { value: 10, label: '10A' },
        { value: 20, label: '20A' },
        { value: 30, label: '30A' },
        { value: 40, label: '40A' },
      ],
      description: 'Maximum charge current',
    },
  },
};

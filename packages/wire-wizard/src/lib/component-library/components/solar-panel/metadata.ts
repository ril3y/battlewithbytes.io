import type { ComponentMetadata } from '../../types';

export const SOLAR_PANEL_METADATA: ComponentMetadata = {
  id: 'solar-panel',
  name: 'Solar Panel',
  category: 'solar',
  description: 'Photovoltaic solar module',
  tags: ['solar', 'pv', 'panel', 'module', 'renewable', 'charging'],
  config: {
    power: {
      type: 'number',
      label: 'Power (Watts)',
      default: 100,
      min: 10,
      max: 600,
      step: 10,
      description: 'Maximum power rating in Watts',
    },
    voltage: {
      type: 'number',
      label: 'Voltage (V)',
      default: 18,
      min: 12,
      max: 60,
      description: 'Operating voltage (Vmpp)',
    },
  },
};

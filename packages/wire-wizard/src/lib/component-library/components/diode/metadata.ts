import type { ComponentMetadata } from '../../types';

export const DIODE_METADATA: ComponentMetadata = {
  id: 'diode',
  name: 'Diode',
  category: 'protection',
  description: 'Diode symbol (standard, LED, Zener, Schottky)',
  tags: ['diode', 'protection', 'led', 'zener', 'schottky', 'rectifier'],
  config: {
    diodeType: { type: 'select', label: 'Type', default: 'standard', options: [{ value: 'standard', label: 'Standard' }, { value: 'led', label: 'LED' }, { value: 'zener', label: 'Zener' }, { value: 'schottky', label: 'Schottky' }] },
    ledColor: { type: 'color', label: 'LED Color', default: '#ff0000' },
    showLabels: { type: 'boolean', label: 'Show Labels', default: true },
  },
};

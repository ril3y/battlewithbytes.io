import type { ComponentMetadata } from '../../types';

export const BATTERY_SYMBOL_METADATA: ComponentMetadata = {
  id: 'battery-symbol',
  name: 'Battery Symbol',
  category: 'power',
  description: 'Generic battery cell symbol',
  tags: ['battery', 'power', 'cell', 'symbol', 'schematic'],
  config: {
    cellCount: { type: 'number', label: 'Cell Count', default: 1, min: 1, max: 16, step: 1 },
    voltage: { type: 'number', label: 'Voltage', default: 12, min: 1, max: 120 },
    showVoltageLabel: { type: 'boolean', label: 'Show Voltage', default: true },
  },
};

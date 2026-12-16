import type { ComponentMetadata } from '../../types';

export const GROUND_SYMBOL_METADATA: ComponentMetadata = {
  id: 'ground-symbol',
  name: 'Ground Symbol',
  category: 'distribution',
  description: 'Electrical ground reference symbol',
  tags: ['ground', 'earth', 'gnd', 'symbol', 'chassis'],
  config: {
    variant: { type: 'select', label: 'Variant', default: 'earth', options: [{ value: 'earth', label: 'Earth Ground' }, { value: 'chassis', label: 'Chassis Ground' }, { value: 'signal', label: 'Signal Ground' }] },
    showLabel: { type: 'boolean', label: 'Show Label', default: false },
  },
};

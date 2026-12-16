import type { ComponentMetadata } from '../../types';

export const RING_TERMINAL_METADATA: ComponentMetadata = {
  id: 'ring-terminal',
  name: 'Ring Terminal',
  category: 'connector',
  description: 'Crimp ring terminal / lug',
  tags: ['ring', 'terminal', 'crimp', 'lug', 'connector'],
  config: {
    wireGauge: { type: 'select', label: 'Wire Gauge', default: 10, options: [{ value: 4, label: '4 AWG' }, { value: 6, label: '6 AWG' }, { value: 8, label: '8 AWG' }, { value: 10, label: '10 AWG' }, { value: 12, label: '12 AWG' }] },
    studSize: { type: 'select', label: 'Stud Size', default: 8, options: [{ value: 6, label: 'M6' }, { value: 8, label: 'M8' }, { value: 10, label: 'M10' }] },
    insulation: { type: 'select', label: 'Insulation', default: 'vinyl', options: [{ value: 'bare', label: 'Bare' }, { value: 'vinyl', label: 'Vinyl' }, { value: 'heat-shrink', label: 'Heat Shrink' }, { value: 'nylon', label: 'Nylon' }] },
    insulationColor: { type: 'color', label: 'Insulation Color', default: '#3498db' },
  },
};

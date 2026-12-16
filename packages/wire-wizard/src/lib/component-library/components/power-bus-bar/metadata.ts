import type { ComponentMetadata } from '../../types';

export const POWER_BUS_BAR_METADATA: ComponentMetadata = {
  id: 'power-bus-bar',
  name: 'Power Bus Bar',
  category: 'distribution',
  description: 'Heavy-duty hex-stud bus bar for high-current battery / DC power distribution',
  tags: ['bus', 'bar', 'power', 'distribution', 'stud', 'battery', 'marine', 'high-current'],
  isCommonBus: true,
  config: {
    numberOfStuds: {
      type: 'number',
      label: 'Number of Studs',
      default: 6,
      min: 2,
      max: 10,
      step: 1,
    },
    studSize: {
      type: 'select',
      label: 'Stud Size',
      default: 'M8',
      options: [
        { value: 'M6', label: 'M6' },
        { value: 'M8', label: 'M8' },
        { value: 'M10', label: 'M10' },
      ],
    },
    baseColor: {
      type: 'color',
      label: 'Base Color',
      default: '#1a1a1a',
      description: 'Insulating base color (#cc0000 = positive, #1a1a1a = negative)',
    },
    currentRating: {
      type: 'select',
      label: 'Current Rating',
      default: 250,
      options: [
        { value: 100, label: '100A' },
        { value: 150, label: '150A' },
        { value: 250, label: '250A' },
        { value: 500, label: '500A' },
        { value: 800, label: '800A' },
      ],
    },
    showCover: {
      type: 'boolean',
      label: 'Show Clear Cover',
      default: false,
      description: 'Render a translucent plastic cover over the studs',
    },
    showLabel: {
      type: 'boolean',
      label: 'Show Rating Label',
      default: true,
    },
  },
};

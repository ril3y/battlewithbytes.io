import type { ComponentMetadata } from '../../types';

export const DC_CONTACTOR_METADATA: ComponentMetadata = {
  id: 'dc-contactor',
  name: 'DC Contactor',
  category: 'relays',
  description: 'High current DC Contactor (e.g., for battery disconnect)',
  tags: ['contactor', 'relay', 'high-current', 'battery', 'disconnect', 'mzj'],
  config: {
    modelLabel: {
      type: 'string',
      label: 'Model Label',
      default: 'MZJ-600A',
      description: 'Text printed on the front face of the contactor',
    },
    amperage: {
      type: 'select',
      label: 'Amperage',
      default: 200,
      options: [
        { value: 100, label: '100A' },
        { value: 200, label: '200A' },
        { value: 300, label: '300A' },
        { value: 400, label: '400A' },
        { value: 500, label: '500A' },
      ],
      description: 'Rated continuous current',
    },
    voltage: {
      type: 'select',
      label: 'Voltage',
      default: 48,
      options: [
        { value: 12, label: '12V' },
        { value: 24, label: '24V' },
        { value: 48, label: '48V' },
        { value: 72, label: '72V' },
      ],
      description: 'Rated coil voltage',
    },
    bodyColor: {
      type: 'color',
      label: 'Body Color',
      default: '#34495e',
      description: 'Color of contactor housing',
    },
    flipHorizontal: {
      type: 'boolean',
      label: 'Flip Horizontal',
      default: false,
      description: 'Mirror the contactor left↔right (also swaps MAIN 1/MAIN 2 and A1/A2 labels)',
    },
  },
};

import type { ComponentMetadata } from '../../types';

export const DC_DC_CONVERTER_METADATA: ComponentMetadata = {
  id: 'dc-dc-converter',
  name: 'DC-DC Converter',
  category: 'distribution',
  description: 'Step-down DC-DC converter with heat sink',
  tags: ['converter', 'dc-dc', 'step-down', 'voltage', 'regulator'],
  config: {
    inputVoltage: {
      type: 'select',
      label: 'Input Voltage',
      default: 48,
      options: [
        { value: 24, label: '24V' },
        { value: 36, label: '36V' },
        { value: 48, label: '48V' },
        { value: 72, label: '72V' },
      ],
      description: 'Input voltage rating',
    },
    outputVoltage: {
      type: 'select',
      label: 'Output Voltage',
      default: 12,
      options: [
        { value: 5, label: '5V' },
        { value: 12, label: '12V' },
        { value: 24, label: '24V' },
      ],
      description: 'Output voltage rating',
    },
  },
};

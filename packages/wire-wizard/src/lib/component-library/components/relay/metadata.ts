import type { ComponentMetadata } from '../../types';

export const RELAY_METADATA: ComponentMetadata = {
  id: 'relay',
  name: 'Automotive Relay',
  category: 'relays',
  description: 'Configurable automotive relay (4-pin/5-pin)',
  tags: ['relay', 'switch', 'automotive', 'spst', 'spdt'],
  config: {
    type: {
      type: 'select',
      label: 'Type',
      default: '5-pin',
      options: [
        { value: '4-pin', label: '4-Pin (SPST)' },
        { value: '5-pin', label: '5-Pin (SPDT)' },
      ],
      description: 'Relay configuration',
    },
    label: {
      type: 'string',
      label: 'Label',
      default: 'RELAY',
      description: 'Label printed on the relay',
    },
    voltage: {
      type: 'select',
      label: 'Voltage',
      default: 12,
      options: [
        { value: 12, label: '12V' },
        { value: 24, label: '24V' },
        { value: 48, label: '48V' },
      ],
      description: 'Rated coil voltage',
    },
    amperage: {
      type: 'select',
      label: 'Amperage',
      default: 40,
      options: [
        { value: 20, label: '20A' },
        { value: 30, label: '30A' },
        { value: 40, label: '40A' },
        { value: 60, label: '60A' },
        { value: 80, label: '80A' },
      ],
      description: 'Rated contact current',
    },
    bodyColor: {
      type: 'color',
      label: 'Body Color',
      default: '#1a1a1a',
      description: 'Color of relay housing',
    },
    showSchematic: {
      type: 'boolean',
      label: 'Show Schematic',
      default: true,
      description: 'Display circuit schematic on top',
    }
  },
};

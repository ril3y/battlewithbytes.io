import type { ComponentMetadata } from '../../types';

export const IGNITION_KEY_SWITCH_METADATA: ComponentMetadata = {
  id: 'ignition-key-switch',
  name: 'Ignition Key Switch',
  category: 'relays',
  description: 'Automotive ignition key switch with 4 positions',
  tags: ['ignition', 'key', 'switch', 'automotive', 'starter'],
  config: {
    position: {
      type: 'select',
      label: 'Key Position',
      default: 'off',
      options: [
        { value: 'off', label: 'OFF' },
        { value: 'acc', label: 'ACC' },
        { value: 'ign', label: 'IGN' },
        { value: 'start', label: 'START' },
      ],
      description: 'Current key position',
    },
  },
};

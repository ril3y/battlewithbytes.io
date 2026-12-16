import type { ComponentMetadata } from '../../types';

export const ESP32_DEVKIT_METADATA: ComponentMetadata = {
  id: 'esp32-devkit',
  name: 'ESP32 DevKit V1',
  category: 'microcontrollers',
  description: 'ESP32-WROOM-32 development board with 30 GPIO pins',
  tags: ['esp32', 'microcontroller', 'wifi', 'bluetooth', 'devkit', 'iot'],
  config: {
    boardColor: {
      type: 'color',
      label: 'Board Color',
      default: '#1a1a1a',
      description: 'PCB color',
    },
    showPinLabels: {
      type: 'boolean',
      label: 'Show Pin Labels',
      default: true,
      description: 'Display GPIO labels on the board',
    },
  },
};

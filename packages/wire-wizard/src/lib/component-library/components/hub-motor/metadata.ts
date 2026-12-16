import type { ComponentMetadata } from '../../types';

export const HUB_MOTOR_METADATA: ComponentMetadata = {
  id: 'hub-motor',
  name: 'Brushless Hub Motor',
  category: 'motor-control',
  description: 'Brushless hub motor with 3-phase wires and harness connectors',
  tags: ['motor', 'hub', 'brushless', 'bldc', 'ev', 'electric', 'wheel'],
  config: {
    hubDiameter: {
      type: 'number',
      label: 'Hub Diameter',
      default: 120,
      min: 80,
      max: 200,
      step: 10,
      description: 'Diameter of the motor hub in pixels',
    },
    voltage: {
      type: 'select',
      label: 'Voltage',
      default: 48,
      options: [
        { value: 24, label: '24V' },
        { value: 36, label: '36V' },
        { value: 48, label: '48V' },
        { value: 60, label: '60V' },
        { value: 72, label: '72V' },
        { value: 84, label: '84V' },
        { value: 96, label: '96V' },
      ],
      description: 'Motor voltage rating',
    },
    powerRating: {
      type: 'select',
      label: 'Power Rating',
      default: 3000,
      options: [
        { value: 500, label: '500W' },
        { value: 1000, label: '1000W' },
        { value: 1500, label: '1500W' },
        { value: 2000, label: '2000W' },
        { value: 3000, label: '3000W' },
        { value: 5000, label: '5000W' },
        { value: 8000, label: '8000W' },
      ],
      description: 'Motor power rating',
    },
    cableColor: {
      type: 'color',
      label: 'Cable Color',
      default: '#ff6600',
      description: 'Color of the phase cable bundle',
    },
    boltCount: {
      type: 'select',
      label: 'Mounting Bolts',
      default: 6,
      options: [
        { value: 4, label: '4 bolts' },
        { value: 6, label: '6 bolts' },
        { value: 8, label: '8 bolts' },
      ],
      description: 'Number of visible mounting bolts',
    },
    showBolts: {
      type: 'boolean',
      label: 'Show Bolts',
      default: true,
      description: 'Display mounting bolts on the hub',
    },
  },
};

import type { ComponentMetadata } from '../../types';

export const BATTERY_DISCONNECT_METADATA: ComponentMetadata = {
  id: 'battery-disconnect',
  name: 'Battery Disconnect Switch',
  category: 'relays',
  description: 'Rotary battery disconnect/isolator switch',
  tags: ['battery', 'disconnect', 'isolator', 'switch', 'kill'],
  config: {
    position: { type: 'select', label: 'Position', default: 'off', options: [{ value: 'on', label: 'ON' }, { value: 'off', label: 'OFF' }] },
    amperage: { type: 'select', label: 'Amperage', default: 200, options: [{ value: 100, label: '100A' }, { value: 200, label: '200A' }, { value: 300, label: '300A' }, { value: 400, label: '400A' }] },
    handleColor: { type: 'color', label: 'Handle Color', default: '#e74c3c' },
  },
};

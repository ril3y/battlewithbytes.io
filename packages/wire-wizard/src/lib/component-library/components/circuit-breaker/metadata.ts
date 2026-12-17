import type { ComponentMetadata } from '../../types';

export const CIRCUIT_BREAKER_METADATA: ComponentMetadata = {
  id: 'circuit-breaker',
  name: 'Circuit Breaker',
  category: 'protection',
  description: 'Resettable circuit breaker',
  tags: ['breaker', 'circuit', 'protection', 'overcurrent', 'reset'],
  config: {
    rating: { type: 'select', label: 'Rating', default: 20, options: [{ value: 5, label: '5A' }, { value: 10, label: '10A' }, { value: 15, label: '15A' }, { value: 20, label: '20A' }, { value: 30, label: '30A' }, { value: 40, label: '40A' }, { value: 50, label: '50A' }] },
    state: { type: 'select', label: 'State', default: 'on', options: [{ value: 'on', label: 'ON' }, { value: 'off', label: 'OFF' }, { value: 'tripped', label: 'Tripped' }] },
  },
};

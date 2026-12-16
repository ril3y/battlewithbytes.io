import type { ComponentMetadata } from '../../types';

export const ANDERSON_CONNECTOR_METADATA: ComponentMetadata = {
  id: 'anderson-connector',
  name: 'Anderson Connector',
  category: 'connector',
  description: 'Anderson SB-series power connector',
  tags: ['anderson', 'connector', 'power', 'sb50', 'sb175', 'sb350'],
  config: {
    size: { type: 'select', label: 'Size', default: 'SB175', options: [{ value: 'SB50', label: 'SB50 (50A)' }, { value: 'SB175', label: 'SB175 (175A)' }, { value: 'SB350', label: 'SB350 (350A)' }] },
    voltage: { type: 'select', label: 'Voltage', default: 48, options: [{ value: 12, label: '12V (Red)' }, { value: 24, label: '24V (Gray)' }, { value: 36, label: '36V (Yellow)' }, { value: 48, label: '48V (Blue)' }] },
    gender: { type: 'select', label: 'Gender', default: 'plug', options: [{ value: 'plug', label: 'Plug' }, { value: 'receptacle', label: 'Receptacle' }] },
  },
};

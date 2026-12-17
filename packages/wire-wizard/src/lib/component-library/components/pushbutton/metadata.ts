import type { ComponentMetadata } from '../../types';

export const PUSHBUTTON_METADATA: ComponentMetadata = {
  id: 'pushbutton',
  name: 'Pushbutton Switch',
  category: 'relays',
  description: 'Momentary pushbutton switch (NO/NC)',
  tags: ['pushbutton', 'momentary', 'switch', 'button'],
  config: {
    type: { type: 'select', label: 'Type', default: 'NO', options: [{ value: 'NO', label: 'Normally Open' }, { value: 'NC', label: 'Normally Closed' }] },
    buttonColor: { type: 'color', label: 'Button Color', default: '#3498db' },
    label: { type: 'string', label: 'Label', default: '' },
    showLabel: { type: 'boolean', label: 'Show Label', default: false },
  },
};

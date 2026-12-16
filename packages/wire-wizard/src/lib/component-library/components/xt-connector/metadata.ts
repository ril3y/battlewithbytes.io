import type { ComponentMetadata } from '../../types';

export const XT_CONNECTOR_METADATA: ComponentMetadata = {
  id: 'xt-connector',
  name: 'XT60/XT90 Connector',
  category: 'connector',
  description: 'XT-series power connector',
  tags: ['xt60', 'xt90', 'connector', 'power', 'lipo', 'battery'],
  config: {
    size: { type: 'select', label: 'Size', default: 'XT60', options: [{ value: 'XT60', label: 'XT60 (60A)' }, { value: 'XT90', label: 'XT90 (90A)' }] },
    gender: { type: 'select', label: 'Gender', default: 'male', options: [{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }] },
  },
};

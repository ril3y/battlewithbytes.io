import React from 'react';
import type { ConfigField } from '../../lib/component-library';
import { ArrayConfigField } from './ArrayConfigField';
import { FieldLabel, SelectInput, TextInput } from './primitives';
import { theme } from './theme';

export type ConfigPrimitiveValue = string | number | boolean;
export type ConfigFieldValue = ConfigPrimitiveValue | ConfigPrimitiveValue[];

interface ConfigFormFieldProps {
  fieldName: string;
  fieldSchema: ConfigField;
  value: ConfigFieldValue;
  onChange: (value: ConfigFieldValue) => void;
  syncValue?: number;
}

/**
 * ConfigFormField Component
 *
 * Renders an input element matching the ConfigField type:
 * number, color, select, string, boolean, or array (delegated to ArrayConfigField).
 */
export const ConfigFormField: React.FC<ConfigFormFieldProps> = ({
  fieldName,
  fieldSchema,
  value,
  onChange,
  syncValue,
}) => {
  const controlId = React.useId();

  const renderInput = () => {
    switch (fieldSchema.type) {
      case 'array':
        return (
          <ArrayConfigField
            fieldName={fieldName}
            fieldSchema={fieldSchema}
            value={Array.isArray(value) ? value as ConfigPrimitiveValue[] : []}
            onChange={onChange as (v: ConfigPrimitiveValue[]) => void}
            syncValue={syncValue}
          />
        );

      case 'number':
        return (
          <TextInput
            id={controlId}
            type="number"
            value={String(value ?? fieldSchema.default)}
            onChange={(e) => onChange(parseFloat(e.target.value))}
            min={fieldSchema.min}
            max={fieldSchema.max}
            step={fieldSchema.step || 1}
          />
        );

      case 'color':
        return (
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <TextInput
              type="color"
              aria-label={`${fieldSchema.label} picker`}
              value={String(value ?? fieldSchema.default)}
              onChange={(e) => onChange(e.target.value)}
            />
            <TextInput
              id={controlId}
              type="text"
              value={String(value ?? fieldSchema.default)}
              onChange={(e) => onChange(e.target.value)}
              style={{ flex: 1 }}
            />
          </div>
        );

      case 'select': {
        // Preserve numeric option types so generators can do arithmetic on
        // selected values (e.g. scale=1.5). HTMLSelectElement.value is always
        // a string, so we coerce based on the schema's option types.
        const optionsAreNumeric = fieldSchema.options?.length
          ? fieldSchema.options.every((o) => typeof o.value === 'number')
          : false;
        return (
          <SelectInput
            id={controlId}
            value={String(value ?? fieldSchema.default)}
            onChange={(e) => {
              const raw = e.target.value;
              onChange(optionsAreNumeric ? Number(raw) : raw);
            }}
          >
            {fieldSchema.options?.map((option) => (
              <option key={String(option.value)} value={String(option.value)}>
                {option.label}
              </option>
            ))}
          </SelectInput>
        );
      }

      case 'boolean':
        return (
          <SelectInput
            id={controlId}
            value={String(value ?? fieldSchema.default)}
            onChange={(e) => onChange(e.target.value === 'true')}
          >
            <option value="true">Yes</option>
            <option value="false">No</option>
          </SelectInput>
        );

      case 'string':
      default:
        return (
          <TextInput
            id={controlId}
            type="text"
            value={String(value ?? fieldSchema.default ?? '')}
            onChange={(e) => onChange(e.target.value)}
          />
        );
    }
  };

  return (
    <div style={{ marginBottom: 16 }}>
      <FieldLabel htmlFor={fieldSchema.type === 'array' ? undefined : controlId}>
        {fieldSchema.label}
      </FieldLabel>
      {renderInput()}
      {fieldSchema.description && (
        <div
          style={{
            marginTop: 6,
            color: theme.inkFaint,
            fontSize: 11,
            lineHeight: 1.4,
          }}
        >
          {fieldSchema.description}
        </div>
      )}
    </div>
  );
};

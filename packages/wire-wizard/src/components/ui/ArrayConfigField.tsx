import React, { useEffect } from 'react';
import type { ConfigField } from '../../lib/component-library';
import { maxArrayItems } from '../../lib/component-library/normalizeConfig';
import type { ConfigPrimitiveValue } from './ConfigFormField';
import { Button, IconButton, PlusIcon, SelectInput, TextInput, XIcon } from './primitives';
import { theme } from './theme';

interface ArrayConfigFieldProps {
    fieldName: string;
    fieldSchema: ConfigField;
    value: ConfigPrimitiveValue[];
    onChange: (value: ConfigPrimitiveValue[]) => void;
    syncValue?: number;
}

function fallbackItemValue(items: ConfigField | undefined): ConfigPrimitiveValue {
    if (!items) return '';
    if (items.options && items.options.length > 0) return items.options[0].value;
    return (items.default as ConfigPrimitiveValue) ?? (items.type === 'number' ? 0 : '');
}

export const ArrayConfigField: React.FC<ArrayConfigFieldProps> = ({
    fieldSchema,
    value = [],
    onChange,
    syncValue,
}) => {
    // Same cap the generator applies, so an imported list cannot render
    // thousands of rows.
    const limit = maxArrayItems(fieldSchema);
    const safeValue = Array.isArray(value) ? value.slice(0, limit) : [];
    const targetLength = syncValue !== undefined ? Math.min(Math.max(0, Math.floor(syncValue) || 0), limit) : undefined;
    const items = fieldSchema.items;
    const itemType = items?.type ?? 'string';

    // Auto-sync length if syncValue is provided
    useEffect(() => {
        if (targetLength !== undefined && safeValue.length !== targetLength) {
            const newArray = [...safeValue];
            if (newArray.length < targetLength) {
                const filler = fallbackItemValue(items);
                while (newArray.length < targetLength) newArray.push(filler);
            } else if (newArray.length > targetLength) {
                newArray.length = targetLength;
            }
            onChange(newArray);
        }
    }, [targetLength, safeValue.length]); // eslint-disable-line react-hooks/exhaustive-deps

    const handleItemChange = (index: number, val: ConfigPrimitiveValue) => {
        const newValue = [...safeValue];
        newValue[index] = val;
        onChange(newValue);
    };

    const addItem = () => {
        if (safeValue.length >= limit) return;
        onChange([...safeValue, fallbackItemValue(items)]);
    };

    const removeItem = (index: number) => {
        if (fieldSchema.minItems && safeValue.length <= fieldSchema.minItems) return;
        onChange(safeValue.filter((_, i) => i !== index));
    };

    const renderItemInput = (item: ConfigPrimitiveValue, index: number) => {
        if (itemType === 'select') {
            return (
                <SelectInput
                    controlSize="sm"
                    aria-label={`Item ${index + 1}`}
                    value={String(item)}
                    onChange={(e) => handleItemChange(index, e.target.value)}
                    style={{ flex: 1 }}
                >
                    {items?.options?.map((opt) => (
                        <option key={String(opt.value)} value={String(opt.value)}>
                            {opt.label}
                        </option>
                    ))}
                </SelectInput>
            );
        }

        if (itemType === 'number') {
            return (
                <TextInput
                    controlSize="sm"
                    aria-label={`Item ${index + 1}`}
                    type="number"
                    value={item as number}
                    onChange={(e) => handleItemChange(index, parseFloat(e.target.value))}
                    min={items?.min}
                    max={items?.max}
                    step={items?.step}
                    style={{ flex: 1 }}
                />
            );
        }

        if (itemType === 'color') {
            return (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flex: 1 }}>
                    <TextInput
                        controlSize="sm"
                        type="color"
                        aria-label={`Item ${index + 1} picker`}
                        value={String(item)}
                        onChange={(e) => handleItemChange(index, e.target.value)}
                    />
                    <TextInput
                        controlSize="sm"
                        aria-label={`Item ${index + 1}`}
                        type="text"
                        value={String(item)}
                        onChange={(e) => handleItemChange(index, e.target.value)}
                        style={{ flex: 1 }}
                    />
                </div>
            );
        }

        return (
            <TextInput
                controlSize="sm"
                aria-label={`Item ${index + 1}`}
                type="text"
                value={String(item)}
                onChange={(e) => handleItemChange(index, e.target.value)}
                style={{ flex: 1 }}
            />
        );
    };

    const isValidLength = targetLength !== undefined ? safeValue.length === targetLength : true;
    const showAddRemove = syncValue === undefined;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {!isValidLength && (
                <div style={{ color: theme.danger, fontSize: 12 }}>
                    Error: Array length ({safeValue.length}) must match {targetLength}
                </div>
            )}

            {safeValue.map((item, index) => (
                <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ color: theme.inkFaint, fontSize: 12, width: 20, fontFamily: theme.fontMono }}>
                        {index + 1}.
                    </span>
                    {renderItemInput(item, index)}

                    {showAddRemove && (
                        <IconButton label="Remove item" variant="danger" size="sm" onClick={() => removeItem(index)}>
                            <XIcon size={14} />
                        </IconButton>
                    )}
                </div>
            ))}

            {showAddRemove && (!fieldSchema.maxItems || safeValue.length < fieldSchema.maxItems) && (
                <Button size="sm" onClick={addItem} style={{ alignSelf: 'flex-start', marginTop: 4 }}>
                    <PlusIcon size={14} /> Add item
                </Button>
            )}
        </div>
    );
};

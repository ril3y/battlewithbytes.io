import React, { useState, useEffect, useMemo, useId } from 'react';
import type { ComponentDefinition } from '../../lib/component-library';
import { generateComponent, normalizeConfig } from '../../lib/component-library';
import { ConfigFormField, type ConfigFieldValue } from './ConfigFormField';
import type { ConnectionPoint } from '../../lib/core/types';
import { reconcilePoints } from '../../lib/components/reconcilePoints';
import { Button, FieldLabel, Modal, TextInput } from './primitives';
import { theme } from './theme';

interface ComponentConfigModalProps {
  component: ComponentDefinition | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (
    config: Record<string, unknown>,
    generatedPoints?: ConnectionPoint[],
    dimensions?: { width: number; height: number },
    svgContent?: string,
    blockName?: string,
  ) => boolean | void; // false: not applied, keep the dialog open
  initialConfig?: Record<string, unknown>;
  initialName?: string;
  existingConnectionPoints?: ConnectionPoint[];
  /** Mirroring of the block being edited; its points are stored mirrored. */
  existingFlip?: { flipH?: boolean; flipV?: boolean };
}

/**
 * ComponentConfigModal
 *
 * Modal that appears when the user picks a configurable component.
 * Drives form fields off the component's config schema, and renders a live
 * preview by calling the library generator on each config change.
 */
export const ComponentConfigModal: React.FC<ComponentConfigModalProps> = ({
  component,
  isOpen,
  onClose,
  onConfirm,
  initialConfig,
  initialName,
  existingConnectionPoints,
  existingFlip,
}) => {
  const nameId = useId();
  const [config, setConfig] = useState<Record<string, unknown>>({});
  const [name, setName] = useState<string>('');
  const [previewSVG, setPreviewSVG] = useState<string>('');
  const [generatedPoints, setGeneratedPoints] = useState<ConnectionPoint[]>([]);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [isValid, setIsValid] = useState(false);
  // Set when the current config cannot be rendered. Confirming then would hand
  // back an empty connection-point list and delete every wire on the block.
  const [generationError, setGenerationError] = useState<string | null>(null);

  // Initialize config with default values or existing config when component changes
  useEffect(() => {
    if (!component) return;
    const defaults: Record<string, unknown> = {};
    Object.entries(component.metadata.config).forEach(([fieldName, fieldSchema]) => {
      defaults[fieldName] = fieldSchema.default;
    });
    // Stored config may be out of range (hand-edited or imported) or lack
    // fields added since it was saved (older blocks have no `scale`): start
    // the form from the defaults overlaid with the same bounded values the
    // generator will use, so the dialog is valid without touching anything.
    setConfig(initialConfig ? { ...defaults, ...normalizeConfig(component.metadata.config, initialConfig) } : defaults);
    // Initialize the block-name field — existing block label when editing,
    // otherwise the component's catalog name as a sensible default.
    setName(initialName ?? component.metadata.name);
  }, [component, initialConfig, initialName]);

  // What the generator produced for the block's saved config. Comparing the
  // block's current points against it shows which pin fields the user edited.
  const baselinePoints = useMemo(() => {
    if (!component || !initialConfig || !existingConnectionPoints) return null;
    try {
      const { connectionPoints, dimensions: size } = generateComponent(component.metadata.id, initialConfig);
      return { connectionPoints, size };
    } catch {
      return null;
    }
  }, [component, initialConfig, existingConnectionPoints]);

  // Regenerate preview SVG, dimensions, and connection points when config changes
  useEffect(() => {
    if (!component) return;
    try {
      const result = generateComponent(component.metadata.id, config);
      setPreviewSVG(result.svg);
      setDimensions(result.dimensions);

      // Pair generated points with the block's existing ones so wires stay
      // attached and pin edits are kept (see reconcilePoints).
      const points = reconcilePoints(
        result.connectionPoints,
        existingConnectionPoints,
        baselinePoints?.connectionPoints,
        existingConnectionPoints && { ...existingFlip, size: result.dimensions, baselineSize: baselinePoints?.size },
      );
      setGeneratedPoints(points);
      setGenerationError(null);
    } catch (err) {
      console.error(`Error generating ${component.metadata.id}:`, err);
      setGenerationError(err instanceof Error ? err.message : String(err));
      setPreviewSVG('');
      setGeneratedPoints([]);
      setDimensions(null);
    }
  }, [component, config, existingConnectionPoints, baselinePoints, existingFlip]);

  // Validate config
  useEffect(() => {
    if (!component) {
      setIsValid(false);
      return;
    }
    let valid = true;
    Object.entries(component.metadata.config).forEach(([fieldName, fieldSchema]) => {
      const value = config[fieldName];
      if (value === undefined || value === null || value === '') {
        valid = false;
        return;
      }
      if (fieldSchema.type === 'number') {
        const numValue = parseFloat(String(value));
        if (isNaN(numValue)) { valid = false; return; }
        if (fieldSchema.min !== undefined && numValue < fieldSchema.min) { valid = false; return; }
        if (fieldSchema.max !== undefined && numValue > fieldSchema.max) { valid = false; return; }
      }
    });
    setIsValid(valid);
  }, [component, config]);

  if (!isOpen || !component) return null;

  const handleFieldChange = (fieldName: string, value: ConfigFieldValue) => {
    setConfig({ ...config, [fieldName]: value });
  };

  const canConfirm = isValid && generationError === null && dimensions !== null;

  const handleConfirm = () => {
    if (canConfirm) {
      const applied = onConfirm(config, generatedPoints, dimensions ?? undefined, previewSVG, name);
      if (applied !== false) onClose();
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="xl"
      flush
      title={`Configure: ${component.metadata.name}`}
      description={component.metadata.description}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleConfirm} disabled={!canConfirm}>
            {initialConfig ? 'Update component' : 'Add to canvas'}
          </Button>
        </>
      }
    >
      <div style={{ flex: 1, display: 'flex', minHeight: 0, overflow: 'hidden' }}>
        <div style={{ flex: 1, padding: 20, overflowY: 'auto', borderRight: `1px solid ${theme.line}` }}>
          {/* Block name — visible label on the canvas. Lives on the block, not in componentConfig. */}
          <div style={{ marginBottom: 20, paddingBottom: 16, borderBottom: `1px solid ${theme.line}` }}>
            <FieldLabel htmlFor={nameId}>Name</FieldLabel>
            <TextInput id={nameId} type="text" value={name} onChange={(e) => setName(e.target.value)} />
            <div style={{ marginTop: 6, color: theme.inkFaint, fontSize: 11, lineHeight: 1.4 }}>
              The label rendered on the canvas (also editable inline by double-clicking it).
            </div>
          </div>

          {Object.keys(component.metadata.config).length === 0 ? (
            <div style={{ color: theme.inkMuted, textAlign: 'center', padding: 40, fontSize: 13 }}>
              No configuration required
            </div>
          ) : (
            Object.entries(component.metadata.config).map(([fieldName, fieldSchema]) => {
              let syncValue: number | undefined = undefined;
              if (fieldSchema.syncWithField && config[fieldSchema.syncWithField] !== undefined) {
                syncValue = Number(config[fieldSchema.syncWithField]);
              }
              return (
                <ConfigFormField
                  key={fieldName}
                  fieldName={fieldName}
                  fieldSchema={fieldSchema}
                  value={config[fieldName] as ConfigFieldValue}
                  onChange={(value) => handleFieldChange(fieldName, value)}
                  syncValue={syncValue}
                />
              );
            })
          )}
        </div>

        <div style={{ width: 360, flexShrink: 0, padding: 20, display: 'flex', flexDirection: 'column', background: theme.ground }}>
          <h3 style={{ margin: '0 0 12px 0', color: theme.inkMuted, fontSize: 12, fontFamily: theme.fontMono, fontWeight: 600 }}>
            Preview
          </h3>
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: theme.surface2,
              borderRadius: theme.radiusPanel,
              border: `1px solid ${theme.line}`,
              padding: 20,
            }}
          >
            <div
              style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              dangerouslySetInnerHTML={{ __html: previewSVG }}
            />
          </div>
          {generationError && (
            <div role="alert" style={{ marginTop: 16, color: theme.danger, fontSize: 12, fontFamily: theme.fontMono }}>
              Cannot render this configuration: {generationError}
            </div>
          )}
          {generatedPoints.length > 0 && (
            <div style={{ marginTop: 16, color: theme.inkMuted, fontSize: 12, fontFamily: theme.fontMono }}>
              Connection points: <span style={{ color: theme.accent }}>{generatedPoints.length}</span>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

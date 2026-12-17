import React from 'react';
import type { WireGauge } from '../../lib/core/types';
import {
  CopyIcon,
  FieldLabel,
  Menu,
  MenuItem,
  MenuSeparator,
  SelectInput,
  SettingsIcon,
  TrashIcon,
} from './primitives';
import { theme } from './theme';

interface ContextMenuProps {
  contextMenu: {
    x: number;
    y: number;
    wireId?: string;
    blockId?: string;
    isConfigurable?: boolean; // Whether the block is configurable
  } | null;
  onClose: () => void;
  onRemoveWire: (wireId: string) => void;
  onAddToBus: (wireId: string) => void;
  onConfigureBlock?: (blockId: string) => void;
  onDuplicateBlock?: (blockId: string) => void;
  onRemoveBlock?: (blockId: string) => void;
  onMirrorBlockHorizontal?: (blockId: string) => void;
  onMirrorBlockVertical?: (blockId: string) => void;
  onSelectNet?: (wireId: string) => void;
  onSetNet?: (wireId: string, netName: string | null) => void;
  onSetGauge?: (wireId: string, gauge: WireGauge | null) => void;
  onSetWireLayer?: (wireId: string, layer: 'top' | 'bottom' | null) => void;
  onOpenPinout?: (wireId: string) => void;
  /** True when either endpoint of the right-clicked wire is a bus port. */
  wireIsBusPort?: boolean;
  /** Existing nets in the diagram, with a representative color per net. */
  nets?: Array<{ name: string; color: string }>;
  /** Available wire gauges to pick from. */
  availableGauges?: WireGauge[];
  /** Current wire's net + gauge + layer so the dropdowns reflect actual state. */
  currentNet?: string | null;
  currentGauge?: WireGauge | null;
  currentWireLayer?: 'top' | 'bottom' | null;
}

const DropdownRow: React.FC<{ label: string; children: React.ReactElement<{ id?: string }> }> = ({
  label,
  children,
}) => (
  <div
    style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', gap: 8 }}
    onClick={(e) => e.stopPropagation()}
  >
    <FieldLabel
      htmlFor={`ww-ctx-${label}`}
      style={{ margin: 0, minWidth: 44, fontSize: 11, color: theme.inkMuted }}
    >
      {label}
    </FieldLabel>
    {React.cloneElement(children, { id: `ww-ctx-${label}` })}
  </div>
);

export const ContextMenu: React.FC<ContextMenuProps> = ({
  contextMenu,
  onClose,
  onRemoveWire,
  onAddToBus,
  onConfigureBlock,
  onDuplicateBlock,
  onRemoveBlock,
  onMirrorBlockHorizontal,
  onMirrorBlockVertical,
  onSelectNet,
  onSetNet,
  onSetGauge,
  onSetWireLayer,
  onOpenPinout,
  wireIsBusPort = false,
  nets = [],
  availableGauges = [],
  currentNet = null,
  currentGauge = null,
  currentWireLayer = null,
}) => {
  if (!contextMenu) return null;

  const act = (fn: () => void) => () => {
    fn();
    onClose();
  };

  return (
    <Menu
      aria-label={contextMenu.wireId ? 'Wire actions' : 'Block actions'}
      style={{
        position: 'fixed',
        left: contextMenu.x,
        top: contextMenu.y,
        zIndex: 2000,
        minWidth: 220,
        overflow: 'hidden',
      }}
      onWheel={(e) => e.stopPropagation()}
    >
      {contextMenu.wireId && (
        <>
          {onOpenPinout && wireIsBusPort && (
            <MenuItem onClick={act(() => onOpenPinout(contextMenu.wireId!))}>View pinout</MenuItem>
          )}

          {onSelectNet && (
            <MenuItem onClick={act(() => onSelectNet(contextMenu.wireId!))}>Select whole net</MenuItem>
          )}

          {/* Net dropdown */}
          {onSetNet && (
            <DropdownRow label="Net">
              <SelectInput
                controlSize="sm"
                value={currentNet ?? ''}
                onChange={(e) => {
                  const val = e.target.value;
                  onSetNet(contextMenu.wireId!, val === '' ? null : val);
                  onClose();
                }}
              >
                <option value="">— None —</option>
                {nets.map((n) => (
                  <option key={n.name} value={n.name}>
                    {n.name}
                  </option>
                ))}
              </SelectInput>
            </DropdownRow>
          )}

          {/* Gauge dropdown */}
          {onSetGauge && availableGauges.length > 0 && (
            <DropdownRow label="Gauge">
              <SelectInput
                controlSize="sm"
                value={currentGauge ?? ''}
                onChange={(e) => {
                  const val = e.target.value as WireGauge | '';
                  onSetGauge(contextMenu.wireId!, val === '' ? null : val);
                  onClose();
                }}
              >
                <option value="">— Default —</option>
                {availableGauges.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </SelectInput>
            </DropdownRow>
          )}

          {/* Wire layer override */}
          {onSetWireLayer && (
            <DropdownRow label="Layer">
              <SelectInput
                controlSize="sm"
                value={currentWireLayer ?? ''}
                onChange={(e) => {
                  const val = e.target.value;
                  onSetWireLayer(contextMenu.wireId!, val === '' ? null : (val as 'top' | 'bottom'));
                  onClose();
                }}
              >
                <option value="">— Auto (use blocks) —</option>
                <option value="top">Always on top</option>
                <option value="bottom">Always below</option>
              </SelectInput>
            </DropdownRow>
          )}

          <MenuItem onClick={act(() => onAddToBus(contextMenu.wireId!))}>Add to bus</MenuItem>
          <MenuSeparator />
          <MenuItem tone="danger" icon={<TrashIcon />} onClick={act(() => onRemoveWire(contextMenu.wireId!))}>
            Delete wire
          </MenuItem>
        </>
      )}

      {/* Block Context Menu */}
      {contextMenu.blockId && (
        <>
          {onConfigureBlock && contextMenu.isConfigurable && (
            <MenuItem icon={<SettingsIcon />} onClick={act(() => onConfigureBlock(contextMenu.blockId!))}>
              Configure component
            </MenuItem>
          )}
          {onDuplicateBlock && (
            <MenuItem icon={<CopyIcon />} onClick={act(() => onDuplicateBlock(contextMenu.blockId!))}>
              Duplicate
            </MenuItem>
          )}
          {onMirrorBlockHorizontal && (
            <MenuItem onClick={act(() => onMirrorBlockHorizontal(contextMenu.blockId!))}>
              Mirror horizontal
            </MenuItem>
          )}
          {onMirrorBlockVertical && (
            <MenuItem onClick={act(() => onMirrorBlockVertical(contextMenu.blockId!))}>
              Mirror vertical
            </MenuItem>
          )}
          {onRemoveBlock && (
            <>
              <MenuSeparator />
              <MenuItem tone="danger" icon={<TrashIcon />} onClick={act(() => onRemoveBlock(contextMenu.blockId!))}>
                Delete
              </MenuItem>
            </>
          )}
        </>
      )}
    </Menu>
  );
};

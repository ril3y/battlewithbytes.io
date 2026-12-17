/**
 * Main Sidebar Component
 * Modular sidebar for the wire wizard with all editing controls
 *
 * Refactored to use React contexts instead of receiving all props.
 * Only page-local state and functions are passed as props.
 */

import React from 'react';
import type { SidebarProps } from './types';
import { BlockEditor } from './BlockEditor';
import { WiresList } from './WiresList';
import { useDiagram } from '../../../lib/core/contexts/DiagramContext';
import { useSelection } from '../../../lib/core/contexts/SelectionContext';
import { useDisplay } from '../../../lib/core/contexts/DisplayContext';
import { theme } from '../theme';

export const Sidebar: React.FC<SidebarProps> = ({
  // Local editing state
  editingPoint,
  setEditingPoint,
}) => {
  // Get state from contexts
  const { wires } = useDiagram();
  const { selectedBlockId, selectedWireId } = useSelection();
  const { sidebarOpen } = useDisplay();

  const selected = selectedBlockId ? 'Block' : selectedWireId ? 'Wire' : null;

  return (
    <div style={{
      width: 350,
      boxSizing: 'border-box',
      background: theme.ground,
      borderRight: `1px solid ${theme.line}`,
      overflowY: 'auto',
      padding: 16,
      color: theme.ink,
      fontFamily: theme.fontMono,
      fontSize: 11,
      transform: sidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
      transition: 'transform 0.3s ease-in-out',
      // Fills the editor body (the positioned row under the toolbar), so it
      // stays clear of whatever the host draws above and below the editor.
      position: 'absolute',
      left: 0,
      top: 0,
      bottom: 0,
      zIndex: 1000,
    }}>
      {/* Selection Info */}
      {selected && (
        <div style={{
          background: theme.surface,
          padding: '8px 10px',
          borderRadius: theme.radiusControl,
          border: `1px solid ${theme.line}`,
          marginBottom: 12,
          display: 'flex',
          alignItems: 'baseline',
          gap: 8,
        }}>
          <span style={{ fontSize: 11, color: theme.inkFaint }}>Selected</span>
          <span style={{ fontSize: 12, fontWeight: 600, color: theme.accent }}>{selected}</span>
        </div>
      )}

      {/* Selected Block Editor */}
      <BlockEditor
        editingPoint={editingPoint}
        setEditingPoint={setEditingPoint}
      />

      {/* Wires */}
      {wires.length > 0 && (
        <WiresList />
      )}
    </div>
  );
};

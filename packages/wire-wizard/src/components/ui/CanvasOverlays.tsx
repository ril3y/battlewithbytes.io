import React from 'react';
import { useInteraction, useBlockCreation } from '../../lib/core/contexts/InteractionContext';
import { useSelection } from '../../lib/core/contexts/SelectionContext';
import { theme } from './theme';

interface CanvasOverlaysProps {
  wireStart: { blockId?: string; pointId?: string; wireId?: string; bendIndex?: number } | null;
}

export const CanvasOverlays: React.FC<CanvasOverlaysProps> = ({
  wireStart
}) => {
  const {
    isBusGroupMode,
    addingToBusWireId,
    placementMode,
    targetBlockId
  } = useInteraction();

  const {
    addBlockMode,
    newBlockShape,
  } = useBlockCreation();

  const {
    selectedWireIds,
    selectedPointId,
    selectedBlockLabelId,
  } = useSelection();

  return (
    <>
      {/* Bus Group Mode Indicator */}
      {isBusGroupMode && (
        <Banner tone={theme.info}>
          Bus group mode: click wires to select • {selectedWireIds.length} selected • Esc to cancel
        </Banner>
      )}

      {/* Add to Bus Mode Indicator */}
      {addingToBusWireId && (
        <Banner tone={theme.violet}>
          Add to bus mode: click target wire with matching endpoints • Esc to cancel
        </Banner>
      )}

      {/* Selected Point Indicator */}
      {selectedPointId && (
        <Banner tone={theme.accent} top={60}>
          Shift+click to start wire • Click to edit • Alt+drag to reposition point • Drag label to move • Press R to rotate
        </Banner>
      )}

      {/* Selected Block Label Indicator */}
      {selectedBlockLabelId && !selectedPointId && (
        <Banner tone={theme.accent} top={60}>
          Block label selected • Drag to move • Press R to rotate
        </Banner>
      )}

      {/* Wire Creation Mode Indicator */}
      {wireStart && (
        <Banner tone={theme.warn}>
          Wire mode: click to add bends • Click destination point to finish • Esc to cancel
        </Banner>
      )}

      {/* Add Block Mode Indicator */}
      {addBlockMode && (
        <Banner tone={theme.accent}>Click canvas to place {newBlockShape} block</Banner>
      )}

      {/* Connection Point Placement Mode Indicator */}
      {placementMode && targetBlockId && (
        <Banner tone={theme.info}>Click on block to place connection point • Esc to exit</Banner>
      )}
    </>
  );
};

/** A status line floated over the top of the canvas; `tone` marks its mode. */
const Banner: React.FC<{ tone: string; top?: number; children: React.ReactNode }> = ({
  tone,
  top = 20,
  children,
}) => (
  <div
    role="status"
    style={{
      position: 'absolute',
      top,
      left: '50%',
      transform: 'translateX(-50%)',
      maxWidth: '90%',
      background: theme.surface,
      color: theme.ink,
      padding: '6px 14px',
      borderRadius: theme.radiusControl,
      border: `1px solid ${theme.lineStrong}`,
      borderLeft: `3px solid ${tone}`,
      fontFamily: theme.fontMono,
      fontSize: 12,
      zIndex: 1000,
      pointerEvents: 'none',
    }}
  >
    {children}
  </div>
);

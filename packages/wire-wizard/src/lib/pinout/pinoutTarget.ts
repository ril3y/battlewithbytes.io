import type { Block, Wire } from '../core/types';

/**
 * Whether the pinout dialog can show this wire: both ends must be attached to
 * existing points and at least one of them must be a bus port. The context
 * menu entry, the keyboard suspension and the dialog itself all use this one
 * answer, so the dialog can never be "open" without being on screen.
 */
export function canOpenPinout(wire: Wire | undefined, blocks: Block[]): boolean {
  if (!wire) return false;
  const end = (blockId?: string, pointId?: string) => {
    if (!blockId || !pointId) return undefined;
    return blocks.find((b) => b.id === blockId)?.connectionPoints.find((p) => p.id === pointId);
  };
  const from = end(wire.fromBlockId, wire.fromPointId);
  const to = end(wire.toBlockId, wire.toPointId);
  return !!from && !!to && (!!from.isBusPort || !!to.isBusPort);
}

import type { ConnectionPointDefinition as LibraryPoint } from '../component-library/types';
import type { ConnectionPoint } from '../core/types';

/** Fields a user can edit on a pin (pinout detail panel) and expects to keep. */
const USER_EDITABLE = ['label', 'color', 'signalType', 'voltage', 'currentRating', 'description'] as const;

/** A generator's point as the diagram stores it, before identity is decided. */
function convert(cp: LibraryPoint): ConnectionPoint {
  return {
    id: cp.id,
    generatorId: cp.id,
    x: cp.x,
    y: cp.y,
    label: cp.label,
    color: cp.color ?? '#9aa0a6',
    shape: cp.shape,
    radius: cp.radius,
    voltage: cp.voltage,
    currentRating: cp.currentRating,
    description: cp.description,
    labelOffsetX: cp.labelOffsetX,
    labelOffsetY: cp.labelOffsetY,
    pinNumber: cp.pinNumber,
    signalType: cp.signalType,
    hidden: cp.hidden,
    isBusPort: cp.isBusPort,
    internalPinIds: cp.internalPinIds,
    isGenerated: true,
  };
}

/**
 * Turn freshly generated points into the block's connection points.
 *
 * With no `existing` points (a new block) this is a plain conversion. When a
 * block is being reconfigured, each generated point is paired with at most one
 * existing point so that wires stay attached:
 *
 *  1. by generator identity (`generatorId`), which survives duplicating a
 *     block (duplicates get new ids) and relabelling a pin;
 *  2. by id, for blocks saved before `generatorId` existed;
 *  3. by the generator's declared `legacyIds` / `legacyLabels`, for points a
 *     generator has since renamed;
 *  4. by label, in order, so repeated labels ("GND", "Spare") pair off one to
 *     one instead of all collapsing onto the first.
 *
 * A paired point keeps its existing id. `internalPinIds` on bus ports are
 * rewritten to the final ids. If `baseline` (the points generated from the
 * block's previous config) is given, fields the user changed since then are
 * kept; everything else takes the newly generated value.
 */
export function reconcilePoints(
  generated: LibraryPoint[],
  existing: ConnectionPoint[] = [],
  baseline: LibraryPoint[] = [],
): ConnectionPoint[] {
  const match: Array<ConnectionPoint | undefined> = generated.map(() => undefined);
  const identityKnown: boolean[] = generated.map(() => false);
  const used = new Set<ConnectionPoint>();

  const pass = (
    test: (cp: LibraryPoint, ep: ConnectionPoint) => boolean,
    sure: boolean,
  ) => {
    generated.forEach((cp, i) => {
      if (match[i]) return;
      const found = existing.find((ep) => !used.has(ep) && test(cp, ep));
      if (found) {
        match[i] = found;
        identityKnown[i] = sure;
        used.add(found);
      }
    });
  };

  pass((cp, ep) => ep.generatorId === cp.id, true);
  // The remaining passes are for points that predate generatorId.
  pass((cp, ep) => ep.generatorId === undefined && ep.id === cp.id, false);
  pass((cp, ep) => ep.generatorId === undefined && !!cp.legacyIds?.includes(ep.id), false);
  pass((cp, ep) => ep.generatorId === undefined && ep.label === cp.label, false);
  pass((cp, ep) => ep.generatorId === undefined && !!cp.legacyLabels?.includes(ep.label), false);

  // Decide final ids: paired points keep theirs, new points take the
  // generator's id unless a kept id already uses it.
  const taken = new Set<string>(match.filter(Boolean).map((ep) => ep!.id));
  const finalId = new Map<string, string>();
  generated.forEach((cp, i) => {
    let id = match[i]?.id;
    if (id === undefined) {
      id = cp.id;
      for (let n = 2; taken.has(id); n++) id = `${cp.id}-${n}`;
      taken.add(id);
    }
    finalId.set(cp.id, id);
  });

  const baselineById = new Map(baseline.map((bp) => [bp.id, convert(bp)]));

  return generated.map((cp, i) => {
    const point = convert(cp);
    point.id = finalId.get(cp.id)!;
    if (point.internalPinIds) {
      point.internalPinIds = point.internalPinIds.map((id) => finalId.get(id) ?? id);
    }
    const prior = match[i];
    const before = baselineById.get(cp.id);
    if (prior && before && identityKnown[i]) {
      const target = point as unknown as Record<string, unknown>;
      for (const field of USER_EDITABLE) {
        if (prior[field] !== before[field]) target[field] = prior[field];
      }
    }
    return point;
  });
}

/**
 * Re-attach wires after a block's points were reconciled. A wire whose end
 * now lands on a hidden pin (a terminal that became an internal pin of a bus
 * port) is moved to that port and remembers the pin. Wires whose end no
 * longer exists are returned separately so the caller can remove them.
 */
export function reattachWires<W extends {
  id: string;
  fromBlockId?: string; fromPointId?: string; fromInternalPinId?: string;
  toBlockId?: string; toPointId?: string; toInternalPinId?: string;
}>(wires: W[], blockId: string, points: ConnectionPoint[]): { wires: W[]; removed: W[] } {
  const byId = new Map(points.map((p) => [p.id, p]));
  const portOf = new Map<string, string>();
  points.forEach((p) => {
    if (p.isBusPort) p.internalPinIds?.forEach((pin) => portOf.set(pin, p.id));
  });

  const kept: W[] = [];
  const removed: W[] = [];
  for (const wire of wires) {
    let next = wire;
    let lost = false;
    for (const end of ['from', 'to'] as const) {
      if (next[`${end}BlockId`] !== blockId) continue;
      const pointId = next[`${end}PointId`];
      const point = pointId === undefined ? undefined : byId.get(pointId);
      if (!point) { lost = true; break; }
      const port = point.hidden ? portOf.get(point.id) : undefined;
      if (port) {
        next = { ...next, [`${end}PointId`]: port, [`${end}InternalPinId`]: point.id };
      } else if (point.hidden) {
        lost = true; break; // hidden pin with no port: nothing to attach to
      }
    }
    if (lost) removed.push(wire); else kept.push(next);
  }
  return { wires: kept, removed };
}

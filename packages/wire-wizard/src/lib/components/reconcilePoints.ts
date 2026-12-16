import type { ConnectionPointDefinition as LibraryPoint } from '../component-library/types';
import type { Conductor, ConnectionPoint } from '../core/types';

/** Fields a user can edit on a pin (pinout detail panel) and expects to keep. */
const USER_EDITABLE = ['label', 'color', 'signalType', 'voltage', 'currentRating', 'description'] as const;

/**
 * For an edit to a generated point: the `overrides` list that remembers which
 * user-editable fields the user has set, so reconfiguring the block keeps
 * them. Returns nothing to merge for hand-made points or untracked fields.
 */
export function recordOverrides(
  point: ConnectionPoint,
  updates: Partial<ConnectionPoint>,
): { overrides?: string[] } {
  if (!point.isGenerated) return {};
  const edited = USER_EDITABLE.filter((f) => f in updates && updates[f] !== point[f]);
  if (edited.length === 0) return {};
  return { overrides: [...new Set([...(point.overrides ?? []), ...edited])] };
}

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
 *  1. by generator identity (`generatorId`, or a `legacyIds` alias of it),
 *     which survives duplicating a block and relabelling a pin.
 *
 * Points saved before `generatorId` existed are then paired:
 *
 *  2. by id;
 *  3. by the generator's declared `legacyIds`, then by label in order (so
 *     repeated labels pair off one to one), then by `legacyLabels`;
 *  4. by position: what is still unpaired on both sides is in generator
 *     order, so if the counts agree they are the same points with edited
 *     labels (a duplicated old block whose pin the user renamed).
 *
 * A paired point keeps its existing id. `internalPinIds` on bus ports are
 * rewritten to the final ids.
 *
 * User edits are kept. Points list the fields the user changed in
 * `overrides` (see recordOverrides) and exactly those are carried over, so a
 * generator that later changes a default is not mistaken for an edit. Points
 * saved before that list existed fall back to a comparison with `baseline`
 * (the points generated from the block's previous config): a field that
 * differs from it, other than a label the generator itself used to produce,
 * is treated as an edit and recorded.
 */
export function reconcilePoints(
  generated: LibraryPoint[],
  existing: ConnectionPoint[] = [],
  baseline: LibraryPoint[] = [],
): ConnectionPoint[] {
  const match: Array<ConnectionPoint | undefined> = generated.map(() => undefined);
  const used = new Set<ConnectionPoint>();

  const pass = (test: (cp: LibraryPoint, ep: ConnectionPoint) => boolean) => {
    generated.forEach((cp, i) => {
      if (match[i]) return;
      const found = existing.find((ep) => !used.has(ep) && test(cp, ep));
      if (found) {
        match[i] = found;
        used.add(found);
      }
    });
  };

  pass((cp, ep) => ep.generatorId === cp.id);
  pass((cp, ep) => ep.generatorId !== undefined && !!cp.legacyIds?.includes(ep.generatorId));
  // The remaining passes are for points that predate generatorId.
  const old = (ep: ConnectionPoint) => ep.generatorId === undefined;
  pass((cp, ep) => old(ep) && ep.id === cp.id);
  pass((cp, ep) => old(ep) && !!cp.legacyIds?.includes(ep.id));
  pass((cp, ep) => old(ep) && ep.label === cp.label);
  pass((cp, ep) => old(ep) && !!cp.legacyLabels?.includes(ep.label));

  // Positional pass. Points a generator added later (ports or hidden pins
  // with no declared history) cannot be what an old point was.
  const couldBeOld = (cp: LibraryPoint) =>
    !((cp.isBusPort || cp.hidden) && !cp.legacyIds?.length && !cp.legacyLabels?.length);
  const leftGenerated = generated.map((cp, i) => i).filter((i) => !match[i] && couldBeOld(generated[i]));
  const leftExisting = existing.filter((ep) => !used.has(ep) && old(ep));
  if (leftExisting.length > 0 && leftExisting.length === leftGenerated.length) {
    leftGenerated.forEach((gi, n) => {
      match[gi] = leftExisting[n];
      used.add(leftExisting[n]);
    });
  }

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
    if (!prior) return point;

    let kept: string[];
    if (prior.overrides || prior.generatorId !== undefined) {
      // Tracked point: exactly the recorded edits, nothing inferred.
      kept = (prior.overrides ?? []).filter((f) => (USER_EDITABLE as readonly string[]).includes(f));
    } else {
      // Untracked point: infer edits once, then they are tracked.
      const before = baselineById.get(cp.id) ?? point;
      kept = USER_EDITABLE.filter((field) => {
        if (prior[field] === undefined || prior[field] === before[field]) return false;
        if (field === 'label' && cp.legacyLabels?.includes(prior.label)) return false;
        return true;
      });
    }
    const target = point as unknown as Record<string, unknown>;
    const source = prior as unknown as Record<string, unknown>;
    for (const field of kept) target[field] = source[field];
    if (kept.length > 0) point.overrides = kept;
    return point;
  });
}

/** Unpaired existing points: their wires would be removed by applying `points`. */
export function lostPointIds(existing: ConnectionPoint[], points: ConnectionPoint[]): string[] {
  const kept = new Set(points.map((p) => p.id));
  return existing.filter((ep) => !kept.has(ep.id)).map((ep) => ep.id);
}

/**
 * Re-attach wires after a block's points were reconciled. A wire whose end
 * now lands on a hidden pin (a terminal that became an internal pin of a bus
 * port) is moved to that port and remembers the pin. If that leaves the wire
 * running port to port with a known pin on each side, the pair becomes the
 * cable's first conductor (carrying the wire's color, net, gauge and label),
 * because that is how port-to-port cables store their pins. Wires whose end
 * no longer exists are returned separately so the caller can remove them.
 *
 * `otherBlocks` supplies the points of every other block, to tell whether
 * the far end of a wire is a bus port.
 */
export function reattachWires<W extends {
  id: string;
  color?: string; label?: string; netName?: string; wireGauge?: Conductor['gauge'];
  conductors?: Conductor[];
  fromBlockId?: string; fromPointId?: string; fromInternalPinId?: string;
  toBlockId?: string; toPointId?: string; toInternalPinId?: string;
}>(
  wires: W[],
  blockId: string,
  points: ConnectionPoint[],
  otherBlocks: Array<{ id: string; connectionPoints: ConnectionPoint[] }> = [],
): { wires: W[]; removed: W[] } {
  const byId = new Map(points.map((p) => [p.id, p]));
  const portOf = new Map<string, string>();
  points.forEach((p) => {
    if (p.isBusPort) p.internalPinIds?.forEach((pin) => portOf.set(pin, p.id));
  });
  const isPort = (bid?: string, pid?: string): boolean => {
    if (!bid || !pid) return false;
    const list = bid === blockId ? points : otherBlocks.find((b) => b.id === bid)?.connectionPoints;
    return !!list?.find((p) => p.id === pid)?.isBusPort;
  };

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
    if (lost) { removed.push(wire); continue; }
    if (
      next !== wire && !next.conductors?.length &&
      next.fromInternalPinId && next.toInternalPinId &&
      isPort(next.fromBlockId, next.fromPointId) && isPort(next.toBlockId, next.toPointId)
    ) {
      const { fromInternalPinId, toInternalPinId, ...rest } = next;
      next = {
        ...rest,
        conductors: [{
          id: `cond_${wire.id}`,
          fromInternalPinId,
          toInternalPinId,
          ...(next.color ? { color: next.color } : {}),
          ...(next.label ? { label: next.label } : {}),
          ...(next.netName ? { netName: next.netName } : {}),
          ...(next.wireGauge ? { gauge: next.wireGauge } : {}),
        }],
      } as unknown as W;
    }
    kept.push(next);
  }
  return { wires: kept, removed };
}

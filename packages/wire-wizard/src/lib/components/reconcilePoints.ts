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
 * Points saved before `generatorId` existed are then paired by position if
 * the block still has the generator's known earlier layout (see below), and
 * otherwise by id, declared `legacyIds`, `legacyLabels`, then label, each
 * existing point used once so repeated labels pair off one to one. Anything
 * left unpaired is reported by the caller before its wires are removed.
 *
 * A paired point keeps its existing id. `internalPinIds` on bus ports are
 * rewritten to the final ids.
 *
 * User edits are kept: points list the fields the user changed in `overrides`
 * (see recordOverrides) and exactly those are carried over, so a generator
 * that later changes a default is not mistaken for an edit. `baseline` (the
 * points generated from the block's previous config) is used only to spot a
 * custom label on a point saved before edits were recorded.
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

  // Everything below is for points saved before generatorId existed.
  const old = (ep: ConnectionPoint) => ep.generatorId === undefined;
  const oldPoints = existing.filter((ep) => !used.has(ep) && old(ep));

  // A generator that declares history (legacyIds / legacyLabels) had a known
  // earlier layout: its current points minus the ports and hidden pins it has
  // added since, in the same order. Blocks keep generator order, including
  // through duplication, so when an untouched old block has exactly that many
  // points, position identifies each one. Labels are not consulted, so a pin
  // the user renamed (even to another pin's name) cannot be mispaired.
  const hasHistory = generated.some((cp) => cp.legacyIds?.length || cp.legacyLabels?.length);
  const couldBeOld = (cp: LibraryPoint) =>
    !((cp.isBusPort || cp.hidden) && !cp.legacyIds?.length && !cp.legacyLabels?.length);
  const oldLayout = generated.map((_cp, i) => i).filter((i) => couldBeOld(generated[i]));
  const knownIds = new Set(generated.flatMap((cp) => [cp.id, ...(cp.legacyIds ?? [])]));
  const positional =
    hasHistory &&
    used.size === 0 &&
    oldPoints.length === existing.length &&
    oldPoints.length === oldLayout.length &&
    // Where an old point still has a generator id, it must agree with its slot.
    oldPoints.every((ep, n) => {
      if (!knownIds.has(ep.id)) return true;
      const cp = generated[oldLayout[n]];
      return ep.id === cp.id || !!cp.legacyIds?.includes(ep.id);
    });

  if (positional) {
    oldLayout.forEach((gi, n) => {
      match[gi] = oldPoints[n];
      used.add(oldPoints[n]);
    });
  } else {
    pass((cp, ep) => old(ep) && ep.id === cp.id);
    pass((cp, ep) => old(ep) && !!cp.legacyIds?.includes(ep.id));
    // A label the old generator produced identifies a point better than a
    // current label that an old point merely happens to share.
    pass((cp, ep) => old(ep) && !!cp.legacyLabels?.includes(ep.label));
    pass((cp, ep) => old(ep) && ep.label === cp.label);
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

    // Recorded edits are always kept. A point saved before edits were
    // recorded may also carry a custom label; that is the one edit inferred,
    // because other fields (colors, descriptions) changed between generator
    // versions and cannot be told apart from edits.
    const kept = new Set<string>(
      (prior.overrides ?? []).filter((f) => (USER_EDITABLE as readonly string[]).includes(f)),
    );
    if (prior.generatorId === undefined) {
      const before = baselineById.get(cp.id) ?? point;
      if (prior.label !== before.label && prior.label !== point.label && !cp.legacyLabels?.includes(prior.label)) {
        kept.add('label');
      }
    }
    const target = point as unknown as Record<string, unknown>;
    const source = prior as unknown as Record<string, unknown>;
    for (const field of kept) target[field] = source[field];
    if (kept.size > 0) point.overrides = [...kept];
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

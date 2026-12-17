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

/** How the block being reconfigured is mirrored, and the sizes involved. */
export interface BlockFlip {
  flipH?: boolean;
  flipV?: boolean;
  /** Size of the newly generated component. */
  size?: { width: number; height: number };
  /** Size the baseline (previous config) was generated at, if different. */
  baselineSize?: { width: number; height: number };
}

function mirrorPoints(
  points: LibraryPoint[],
  flip: BlockFlip | undefined,
  size: { width: number; height: number } | undefined,
): LibraryPoint[] {
  if (!flip || !size || (!flip.flipH && !flip.flipV)) return points;
  return points.map((cp) => ({
    ...cp,
    x: flip.flipH ? size.width - cp.x : cp.x,
    y: flip.flipV ? size.height - cp.y : cp.y,
  }));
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
 * Points saved before `generatorId` existed are paired on evidence, strongest
 * first: a generator id (or declared `legacyIds`); the `_pt_<n>` position a
 * duplicated block's ids record, where the label confirms it or the whole
 * layout is known to have been copied; then `legacyLabels` and labels, only
 * where unambiguous; then the last point left for the last slot. A pairing
 * that the point's coordinates contradict is refused. A point whose evidence
 * conflicts stays unpaired, and the caller asks before removing its wires.
 * Points the user added by hand are passed through untouched.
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
  generatedUnflipped: LibraryPoint[],
  existing: ConnectionPoint[] = [],
  baselineUnflipped: LibraryPoint[] = [],
  flip?: BlockFlip,
): ConnectionPoint[] {
  // A mirrored block stores its points mirrored (see the Mirror actions), so
  // bring the generator's output into the block's coordinates first: new
  // points by the new size, the baseline by the size it was generated at.
  const generated = mirrorPoints(generatedUnflipped, flip, flip?.size);
  const baseline = mirrorPoints(baselineUnflipped, flip, flip?.baselineSize ?? flip?.size);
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

  // Everything below is for points saved before generatorId existed. Their
  // identity has to be worked out from evidence, strongest first, and a point
  // whose evidence conflicts is left unpaired: the caller then asks before
  // its wires are removed, which is better than quietly rewiring it.
  const old = (ep: ConnectionPoint) => ep.generatorId === undefined && !!ep.isGenerated;
  const oldPoints = existing.filter((ep) => !used.has(ep) && old(ep));
  const indexOfId = new Map(generated.map((cp, i) => [cp.id, i]));
  const pair = (gi: number, ep: ConnectionPoint) => {
    match[gi] = ep;
    used.add(ep);
  };
  // Geometry as a veto. Generated points sit where the generator put them,
  // so an old point that is exactly where the earlier layout had one pin
  // (and only that pin) cannot be a different pin. A proposed pairing that
  // contradicts this is refused, and the point is set aside for good: it is
  // never paired by a weaker rule, so the user is asked about its wires.
  // Coordinates never create a pairing on their own (pins can be moved).
  const couldBeOld = (cp: LibraryPoint) =>
    !((cp.isBusPort || cp.hidden) && !cp.legacyIds?.length && !cp.legacyLabels?.length);
  const earlier = (baseline.length > 0 ? baseline : generated).filter(couldBeOld);
  const at = new Map<string, string | null>();
  for (const cp of earlier) {
    const key = `${cp.x},${cp.y}`;
    at.set(key, at.has(key) ? null : cp.id); // null: shared spot, says nothing
  }
  const setAside = new Set<ConnectionPoint>();
  const tryPair = (gi: number, ep: ConnectionPoint): boolean => {
    const placed = at.get(`${ep.x},${ep.y}`);
    if (placed && placed !== generated[gi].id) {
      setAside.add(ep);
      return false;
    }
    pair(gi, ep);
    return true;
  };
  // What the generator's label evidence says about an old point: 'agree' if
  // the label belongs to that generated point, 'conflict' if it is a label
  // only other generated points have, 'none' if it is the user's own text.
  const labelsOf = (cp: LibraryPoint) => [cp.label, ...(cp.legacyLabels ?? [])];
  const knownLabels = new Set(
    generated.filter((cp) => !((cp.isBusPort || cp.hidden) && !cp.legacyIds?.length && !cp.legacyLabels?.length)).flatMap(labelsOf),
  );
  const labelEvidence = (gi: number, ep: ConnectionPoint) =>
    labelsOf(generated[gi]).includes(ep.label) ? 'agree' : knownLabels.has(ep.label) ? 'conflict' : 'none';

  // 1. The id is the generator's own (or one it declares it used to use).
  for (const ep of oldPoints) {
    const gi = generated.findIndex((cp, i) => !match[i] && (cp.id === ep.id || !!cp.legacyIds?.includes(ep.id)));
    if (gi >= 0) pair(gi, ep);
  }

  // 2. A duplicated block's ids end in `_pt_<n>`, where n was the point's
  // position in the block it was copied from. If that block still had the
  // whole earlier layout (the points generated for the previous config,
  // minus the ports and hidden pins a generator added later without declaring
  // history), n names the pin outright and a different label is a rename.
  // That is proven when the layout's last terminal is still here under its
  // own number. Otherwise terminals may have been removed before the copy,
  // which renumbers everything after them, so a position is believed only
  // where the label confirms it.
  const earlierLayout = earlier.map((cp) => cp.id);
  const claims: Array<{ ep: ConnectionPoint; gi: number; n: number }> = [];
  let outOfRange = false;
  for (const ep of oldPoints) {
    if (used.has(ep)) continue;
    const m = /_pt_(\d+)$/.exec(ep.id);
    if (!m) continue;
    const n = Number(m[1]);
    if (n >= earlierLayout.length) { outOfRange = true; continue; }
    const gi = indexOfId.get(earlierLayout[n]);
    if (gi !== undefined && !match[gi]) claims.push({ ep, gi, n });
  }
  const distinct = new Set(claims.map((c) => c.gi)).size === claims.length;
  const wholeLayoutCopied =
    !outOfRange &&
    claims.some((c) => c.n === earlierLayout.length - 1 && labelEvidence(c.gi, c.ep) !== 'conflict');
  for (const { ep, gi } of claims) {
    if (distinct && (wholeLayoutCopied || labelEvidence(gi, ep) === 'agree')) tryPair(gi, ep);
  }

  // 3. Label, for whatever is left, and only where it is unambiguous: as many
  // unpaired old points carry the label as unpaired generated points do.
  const byLabel = (labels: (cp: LibraryPoint) => string[]) => {
    const groups = new Map<string, number[]>();
    generated.forEach((cp, i) => {
      // An old point can only be a pin the earlier layout had.
      if (match[i] || !couldBeOld(cp)) return;
      for (const label of labels(cp)) groups.set(label, [...(groups.get(label) ?? []), i]);
    });
    for (const [label, slots] of groups) {
      const open = slots.filter((i) => !match[i]);
      const candidates = oldPoints.filter((ep) => !used.has(ep) && !setAside.has(ep) && ep.label === label);
      if (candidates.length === 0 || candidates.length !== open.length) continue;
      open.forEach((gi, n) => tryPair(gi, candidates[n]));
    }
  };
  byLabel((cp) => cp.legacyLabels ?? []);
  byLabel((cp) => [cp.label]);

  // 4. Elimination: exactly one old point and one slot of the earlier layout
  // are left, so they are each other's.
  const lastOld = oldPoints.filter((ep) => !used.has(ep) && !setAside.has(ep));
  const lastSlots = generated.map((_cp, i) => i).filter((i) => !match[i] && couldBeOld(generated[i]));
  if (lastOld.length === 1 && lastSlots.length === 1 && setAside.size === 0) tryPair(lastSlots[0], lastOld[0]);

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

  const result = generated.map((cp, i) => {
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

  // Points the user added by hand are not the generator's to remove.
  const handMade = existing.filter((ep) => !ep.isGenerated && ep.generatorId === undefined && !taken.has(ep.id));
  return [...result, ...handMade];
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

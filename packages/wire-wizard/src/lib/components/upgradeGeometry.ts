/**
 * Bring a loaded diagram's components up to the current layout.
 *
 * A block stores its own size and wire points, so when a generator's layout
 * changes (COMPONENT_GEOMETRY_VERSION), blocks saved earlier still hold the
 * old numbers while the drawing is regenerated from the new code: the dots
 * would sit beside the terminals drawn for them. Each such block is laid out
 * again here, once, and stamped with the version.
 *
 * Only blocks whose component actually changed are laid out (GEOMETRY_CHANGES);
 * the rest are just stamped. Of those, only size, position and the
 * coordinates of generated points change. Ids, labels, colours, pin edits,
 * hand-made points and every wire attachment are kept, and no point is added
 * or removed. A block that cannot be brought over without a guess is left
 * exactly as it was.
 *
 * A wire corner next to a point that moved is moved with it when that keeps
 * a straight run straight (see straightenWires).
 */

import type { Block, ConnectionPoint, Wire } from '../core/types';
import { DEFAULT_GRID_SIZE } from '../core/constants';
import { getGlobalPos } from '../core/utils';
import {
  COMPONENT_GEOMETRY_VERSION,
  GEOMETRY_CHANGES,
  componentScale,
  generateComponentGeometry,
  getComponent,
} from '../component-library';
import { lostPointIds, reconcilePoints } from './reconcilePoints';

const GRID = DEFAULT_GRID_SIZE;
const snap = (n: number) => Math.round(n / GRID) * GRID;

/** Farthest a wire corner is moved to follow its point. */
const MAX_CORNER_MOVE = 3 * GRID;

/** Largest change of size for which a resized block's position is searched. */
const MAX_SLACK = 20 * GRID;

type Position = { x: number; y: number };

/**
 * Whether a block's component is laid out differently now than when the block
 * was saved. Most components are not, and those blocks are only stamped: a
 * point the user moved by hand on them stays where it was put.
 */
function layoutChanged(block: Block, since: number): boolean {
  for (const [version, ids] of Object.entries(GEOMETRY_CHANGES)) {
    if (Number(version) > since && ids.includes(block.componentType!)) return true;
  }
  // Version 2 also changed how every scaled component is sized and placed.
  // The scale as the registry reads it: an invalid one is drawn at 1.
  return since < 2 && componentScale(block.componentConfig) !== 1;
}

/** The block laid out by the current generator, or null to leave it alone. */
export function refreshBlockGeometry(block: Block): Block | null {
  if (!block.componentType || block.componentType === 'custom-svg') return null;
  const since = block.geometryVersion ?? 1;
  if (since >= COMPONENT_GEOMETRY_VERSION) return null;
  if (!getComponent(block.componentType)) return null;
  if (!layoutChanged(block, since)) return { ...block, geometryVersion: COMPONENT_GEOMETRY_VERSION };

  let layout: ReturnType<typeof generateComponentGeometry>;
  try {
    // The same config BlockShape draws from.
    layout = generateComponentGeometry(block.componentType, {
      ...(block.componentConfig ?? {}),
      id: block.id,
      color: block.color,
    });
  } catch {
    return null;
  }
  const { width, height } = layout.dimensions;

  // Pair each stored point with the generator's (reconcilePoints knows the
  // history of point ids). If any stored point has no counterpart, this is
  // not simply the same component drawn again, and it is not touched.
  const reconciled = reconcilePoints(layout.connectionPoints, block.connectionPoints, undefined, {
    flipH: block.flipH,
    flipV: block.flipV,
    size: layout.dimensions,
  });
  if (lostPointIds(block.connectionPoints, reconciled).length > 0) return null;
  const placed = new Map(reconciled.map((p) => [p.id, p]));

  // Points the generator has gained since the block was saved (the ports and
  // pins of a connector, say) are not added here: that is a reconfigure, and
  // the user's to make.
  const connectionPoints: ConnectionPoint[] = block.connectionPoints.map((point) => {
    const next = placed.get(point.id)!;
    // A hand-made point comes back as the same object and stays where it is.
    // So does a terminal the generator now folds away behind a port: until
    // the block is reconfigured it is still drawn, and wired, on its own.
    const stays = next === point || (next.hidden && !point.hidden);
    return stays || (next.x === point.x && next.y === point.y) ? point : { ...point, x: next.x, y: next.y };
  });

  // Two cases are left for the user rather than guessed at. A point that
  // stays put may no longer be inside a block that got smaller. And two
  // points that were apart may not end up on one spot, where neither could
  // be picked or told from the other.
  if (connectionPoints.some((p) => p.x < 0 || p.y < 0 || p.x > width || p.y > height)) return null;
  const cameFrom = new Map<string, string>();
  for (const [i, point] of connectionPoints.entries()) {
    if (point.hidden) continue;
    const was = `${block.connectionPoints[i].x},${block.connectionPoints[i].y}`;
    const now = `${point.x},${point.y}`;
    if ((cameFrom.get(now) ?? was) !== was) return null;
    cameFrom.set(now, was);
  }

  // A block that changes size stays centred where it was, on the grid.
  const resized = width !== block.width || height !== block.height;
  const hadOwnViewBox = block.svgViewBox !== undefined && block.svgViewBox !== `0 0 ${block.width} ${block.height}`;
  return {
    ...block,
    x: resized ? snap(block.x + (block.width - width) / 2) : block.x,
    y: resized ? snap(block.y + (block.height - height) / 2) : block.y,
    width,
    height,
    ...(hadOwnViewBox ? {} : { svgViewBox: `0 0 ${width} ${height}` }),
    connectionPoints,
    geometryVersion: COMPONENT_GEOMETRY_VERSION,
  };
}

const endKey = (blockId: string, pointId: string) => `${blockId}\u0000${pointId}`;

/** One end of a wire: on a block's point, on a junction, loose, or unknown. */
type WireEnd =
  | { kind: 'point'; key: string; at: Position }
  | { kind: 'junction'; at: Position }
  | { kind: 'loose'; at: Position }
  | { kind: 'none' };

function endOf(wire: Wire, isFrom: boolean, blocks: Block[]): WireEnd {
  const jx = isFrom ? wire.fromJunctionX : wire.toJunctionX;
  const jy = isFrom ? wire.fromJunctionY : wire.toJunctionY;
  if (jx !== undefined && jy !== undefined) return { kind: 'junction', at: { x: jx, y: jy } };
  const blockId = isFrom ? wire.fromBlockId : wire.toBlockId;
  const pointId = isFrom ? wire.fromPointId : wire.toPointId;
  if (blockId && pointId) {
    const block = blocks.find((b) => b.id === blockId);
    if (!block?.connectionPoints.some((p) => p.id === pointId)) return { kind: 'none' };
    return { kind: 'point', key: endKey(blockId, pointId), at: getGlobalPos(blocks, blockId, pointId) };
  }
  const lx = isFrom ? wire.fromLooseX : wire.toLooseX;
  const ly = isFrom ? wire.fromLooseY : wire.toLooseY;
  return lx !== undefined && ly !== undefined ? { kind: 'loose', at: { x: lx, y: ly } } : { kind: 'none' };
}

/** A place a wire passes through: an end, or one of its corners. */
type Vertex = WireEnd | { kind: 'bend'; at: Position };

/** Most corners and junctions one run may take along. */
const MAX_RUN = 500;

/**
 * Move wire corners that sat next to a moved point.
 *
 * Take a wire that left its point straight down to a corner and then turned.
 * If the point moves sideways and the corner does not, that first run is now
 * slanted. So the run takes the point's new position on that axis, which also
 * puts it exactly straight where it was a few pixels off before.
 *
 * The run is everything in one line with that first corner: corners stacked
 * with it, a T-junction on it (the editor splits a wire in two where another
 * joins it, so the junction is where three wire ends share coordinates), and
 * the pieces that carry on from the junction in the same line.
 *
 * Nothing at all is moved when that would be a guess: the run was not close
 * to straight, it leads straight into another point or loose end that stays
 * where it is, something next to it is nearly but not exactly in line, a
 * junction it does not own sits on it, the move is more than three grid
 * cells, or a bus is involved.
 */
function straightenWires(
  wires: Wire[],
  moved: Map<string, { from: Position; to: Position }>,
  blocks: Block[],
): Wire[] {
  const out = wires.map((w) => ({ ...w, bendPoints: w.bendPoints.map((p) => ({ ...p })) }));
  let touched = false;

  // Vertex i of a wire: 0 is its "from" end, 1..n its corners, n + 1 its "to" end.
  const vertex = (w: Wire, i: number): Vertex =>
    i <= 0 ? endOf(w, true, blocks)
    : i > w.bendPoints.length ? endOf(w, false, blocks)
    : { kind: 'bend', at: w.bendPoints[i - 1] };
  const spot = (p: Position) => `${p.x},${p.y}`;

  for (const wire of out) {
    if (wire.busGroupId) continue;
    for (const isFrom of [true, false]) {
      const origin = endOf(wire, isFrom, blocks);
      const move = origin.kind === 'point' ? moved.get(origin.key) : undefined;
      if (origin.kind !== 'point' || !move) continue;

      const first = vertex(wire, isFrom ? 1 : wire.bendPoints.length);
      if (first.kind !== 'bend' && first.kind !== 'junction') continue;
      const along: 'x' | 'y' | null =
        Math.abs(first.at.x - move.from.x) < GRID && Math.abs(first.at.y - move.from.y) >= GRID ? 'x'
        : Math.abs(first.at.y - move.from.y) < GRID && Math.abs(first.at.x - move.from.x) >= GRID ? 'y'
        : null;
      if (!along) continue;
      const across = along === 'x' ? 'y' : 'x';
      const was = first.at[along];
      const target = move.to[along];
      if (was === target || Math.abs(target - was) > MAX_CORNER_MOVE) continue;

      // Walk the run. Corners are told apart by identity, junctions by where they are.
      const corners = new Set<Position>();
      const junctions = new Set<string>();
      const queue: Vertex[] = [first];
      let ok = true;
      let lo = move.from[across];
      let hi = lo;

      const consider = (v: Vertex) => {
        if (v.kind === 'none') return;
        if (v.kind === 'point' && v.key === origin.key) return;
        if (v.kind === 'bend' || v.kind === 'junction') {
          if (v.at[along] === was) queue.push(v);
          else if (Math.abs(v.at[along] - was) < GRID) ok = false; // nearly in line: would be bent
          return;
        }
        // A point or loose end stays where it is. Fine if the run lands on it
        // or leaves it sideways; not if it would be pulled out of line with it.
        if (Math.abs(v.at[along] - target) >= 0.01 && Math.abs(v.at[along] - was) < GRID) ok = false;
      };

      while (ok && queue.length > 0) {
        const v = queue.pop()!;
        if (v.kind === 'bend') {
          if (corners.has(v.at)) continue;
          corners.add(v.at);
          const owner = out.find((w) => w.bendPoints.includes(v.at))!;
          if (owner.busGroupId) { ok = false; break; }
          const i = owner.bendPoints.indexOf(v.at) + 1;
          consider(vertex(owner, i - 1));
          consider(vertex(owner, i + 1));
        } else if (v.kind === 'junction') {
          if (junctions.has(spot(v.at))) continue;
          junctions.add(spot(v.at));
          for (const w of out) {
            for (const from of [true, false]) {
              const end = endOf(w, from, blocks);
              if (end.kind !== 'junction' || spot(end.at) !== spot(v.at)) continue;
              if (w.busGroupId) ok = false;
              consider(vertex(w, from ? 1 : w.bendPoints.length));
            }
          }
        }
        if (v.kind === 'bend' || v.kind === 'junction') {
          lo = Math.min(lo, v.at[across]);
          hi = Math.max(hi, v.at[across]);
        }
        if (corners.size + junctions.size > MAX_RUN) ok = false;
      }
      if (!ok) continue;

      // A junction lying on the run that is not part of it belongs to wires
      // this one merely passes. Moving the run would pull away from it, or
      // onto it; neither is ours to decide.
      // The same goes for one where the run would land, or that it would
      // sweep across on the way: junctions on one spot are one junction, so
      // landing on it would join two nets.
      lo = Math.min(lo, move.to[across]);
      hi = Math.max(hi, move.to[across]);
      const foreign = out.some((w) => [true, false].some((from) => {
        const end = endOf(w, from, blocks);
        return end.kind === 'junction' && !junctions.has(spot(end.at))
          && end.at[along] > Math.min(was, target) - GRID && end.at[along] < Math.max(was, target) + GRID
          && end.at[across] >= lo && end.at[across] <= hi;
      }));
      if (foreign) continue;

      for (const w of out) {
        for (const from of [true, false]) {
          const end = endOf(w, from, blocks);
          if (end.kind !== 'junction' || !junctions.has(spot(end.at))) continue;
          if (along === 'x') {
            if (from) w.fromJunctionX = target; else w.toJunctionX = target;
          } else if (from) w.fromJunctionY = target; else w.toJunctionY = target;
        }
      }
      for (const corner of corners) corner[along] = target;
      touched = true;
    }
  }
  return touched ? out : wires;
}

/** Where a wire end is, given the blocks as they now stand. */
function wireEnd(wire: Wire, isFrom: boolean, blocks: Block[]): Position | null {
  const end = endOf(wire, isFrom, blocks);
  return end.kind === 'none' ? null : end.at;
}

/**
 * Where to put a block that changed size.
 *
 * Its old position says only roughly where it belongs: anywhere inside the
 * space it used to take up is as true to the diagram as anywhere else. A wire
 * that runs from one of its points straight to another component, with no
 * corner that could follow, is straight for only one of those positions. So
 * the position that leaves the most such wires straight is chosen, and the
 * centred one when there is nothing to choose between them.
 */
function settleResizedBlock(before: Block, after: Block, blocks: Block[], wires: Wire[]): Block {
  const direct = wires.filter((w) =>
    w.bendPoints.length === 0 && !w.busGroupId && (w.fromBlockId === before.id) !== (w.toBlockId === before.id));
  if (direct.length === 0) return after;

  // A saved size is only known to be a finite number. One far from the
  // generator's says nothing useful about where the block belongs, and is
  // not searched.
  const slackX = before.width - after.width;
  const slackY = before.height - after.height;
  if (!(Math.abs(slackX) <= MAX_SLACK && Math.abs(slackY) <= MAX_SLACK)) return after;

  const steps = (from: number, slack: number): number[] => {
    const lo = Math.floor(Math.min(from, from + slack) / GRID) * GRID;
    const hi = Math.ceil(Math.max(from, from + slack) / GRID) * GRID;
    const out: number[] = [];
    for (let k = 0; lo + k * GRID <= hi && k <= 2 * MAX_SLACK / GRID; k++) out.push(lo + k * GRID);
    return out;
  };
  const xs = steps(before.x, slackX);
  const ys = steps(before.y, slackY);

  let best = after;
  let bestScore = -1;
  let bestDistance = Infinity;
  for (const x of xs) {
    for (const y of ys) {
      const candidate = { ...after, x, y };
      const placed = blocks.map((b) => (b.id === candidate.id ? candidate : b));
      let score = 0;
      for (const w of direct) {
        const a = wireEnd(w, true, placed);
        const b = wireEnd(w, false, placed);
        if (a && b && (Math.abs(a.x - b.x) < 0.01 || Math.abs(a.y - b.y) < 0.01)) score++;
      }
      const distance = Math.abs(x - after.x) + Math.abs(y - after.y);
      if (score > bestScore || (score === bestScore && distance < bestDistance)) {
        best = candidate;
        bestScore = score;
        bestDistance = distance;
      }
    }
  }
  return best;
}

/**
 * Lay out again every block saved with an older component layout, and keep
 * the wires on them straight. Returns the same object when nothing is due.
 */
export function upgradeDiagramGeometry<T extends { blocks: Block[]; wires: Wire[] }>(data: T): T {
  let changed = false;
  const blocks = data.blocks.map((block) => {
    const next = refreshBlockGeometry(block);
    if (next) changed = true;
    return next ?? block;
  });
  if (!changed) return data;

  data.blocks.forEach((before, i) => {
    const after = blocks[i];
    if (after !== before && (after.width !== before.width || after.height !== before.height)) {
      blocks[i] = settleResizedBlock(before, after, blocks, data.wires);
    }
  });

  const moved = new Map<string, { from: Position; to: Position }>();
  data.blocks.forEach((before, i) => {
    const after = blocks[i];
    if (after === before) return;
    for (const point of after.connectionPoints) {
      const from = getGlobalPos([before], before.id, point.id);
      const to = getGlobalPos([after], after.id, point.id);
      if (from.x !== to.x || from.y !== to.y) moved.set(endKey(before.id, point.id), { from, to });
    }
  });

  const wires = moved.size > 0
    ? straightenWires(data.wires, moved, blocks)
    : data.wires;
  return { ...data, blocks, wires };
}

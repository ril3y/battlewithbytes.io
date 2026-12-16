import { generateComponent } from '../../component-library';
import type { ConnectionPoint } from '../../core/types';
import { reconcilePoints, reattachWires } from '../reconcilePoints';

const gen = (id: string) => generateComponent(id, {}).connectionPoints;
const ids = (points: ConnectionPoint[]) => points.map((p) => p.id);

function summary(points: ConnectionPoint[]) {
  return {
    ports: points.filter((p) => p.isBusPort).length,
    hidden: points.filter((p) => p.hidden).length,
    duplicateIds: points.length - new Set(ids(points)).size,
  };
}

/** What duplicating a block does to its points (useBlockOperations). */
function duplicate(points: ConnectionPoint[]): ConnectionPoint[] {
  const idMap = new Map(points.map((p, i) => [p.id, `dup_pt_${i}`]));
  return points.map((p) => ({ ...p, id: idMap.get(p.id)!, internalPinIds: p.internalPinIds?.map((id) => idMap.get(id) ?? id) }));
}

describe.each(['kelly-kls', 'hub-motor'])('reconcilePoints: %s', (componentId) => {
  const generated = gen(componentId);
  const fresh = reconcilePoints(generated);

  it('keeps pinout data on a new block', () => {
    expect(summary(fresh).ports).toBe(3);
    expect(summary(fresh).hidden).toBeGreaterThan(0);
    expect(summary(fresh).duplicateIds).toBe(0);
  });

  it('is unchanged by an update with the same config', () => {
    expect(reconcilePoints(generated, fresh, generated)).toEqual(fresh);
  });

  it('keeps a duplicated block intact through an update', () => {
    const copy = duplicate(fresh);
    const updated = reconcilePoints(generated, copy, generated);
    expect(updated).toEqual(copy);
    expect(summary(updated)).toEqual(summary(fresh));
    // every bus port still points at pins that exist in the same block
    const all = new Set(ids(updated));
    updated.filter((p) => p.isBusPort).forEach((p) => p.internalPinIds!.forEach((id) => expect(all.has(id)).toBe(true)));
  });

  it('keeps user edits to a pin and still applies generator changes', () => {
    const edited = fresh.map((p, i) => (i === 0 ? { ...p, label: 'My label', color: '#123456' } : p));
    const moved = generated.map((g) => ({ ...g, x: g.x + 5 }));
    const updated = reconcilePoints(moved, edited, generated);
    expect(updated[0]).toMatchObject({ label: 'My label', color: '#123456', x: fresh[0].x + 5 });
    expect(updated[1].label).toBe(fresh[1].label);
  });
});

describe('reconcilePoints: repeated labels', () => {
  it('pairs points with the same label one to one', () => {
    const lib = [1, 2, 3].map((n) => ({ id: `g${n}`, label: 'GND', x: n, y: 0, type: 'ground' as const }));
    const existing: ConnectionPoint[] = [1, 2, 3].map((n) => ({ id: `old${n}`, label: 'GND', x: 0, y: 0, color: '#000' }));
    expect(ids(reconcilePoints(lib, existing))).toEqual(['old1', 'old2', 'old3']);
  });
});

describe('blocks saved before the pinout generators', () => {
  it('hub motor: wires on the old harness terminals stay attached to the new ports', () => {
    const old: ConnectionPoint[] = [1, 2, 3].map((n) => ({ id: `harness-${n}`, label: `Harness ${n}`, x: 0, y: 0, color: '#fff', isGenerated: true }));
    const points = reconcilePoints(gen('hub-motor'), old);
    const port = points.find((p) => p.generatorId === 'hall-bus')!;
    expect(port.id).toBe('harness-1');
    const wires = [{ id: 'w', fromBlockId: 'm', fromPointId: 'harness-1', toBlockId: 'x', toPointId: 'p' }];
    const result = reattachWires(wires, 'm', points);
    expect(result.removed).toEqual([]);
    expect(result.wires).toEqual(wires);
  });

  it('kelly: a wire on old J3-1 moves to the Hall port and remembers its pin', () => {
    const old: ConnectionPoint[] = [
      { id: 'j3-1', label: 'J3-1', x: 0, y: 0, color: '#fff', isGenerated: true },
      { id: 'j1-2', label: 'J1-2', x: 0, y: 0, color: '#fff', isGenerated: true },
    ];
    const points = reconcilePoints(gen('kelly-kls'), old);
    const hallPort = points.find((p) => p.generatorId === 'hall-bus')!;
    const j1Port = points.find((p) => p.generatorId === 'j1-bus')!;
    const wires = [
      { id: 'a', fromBlockId: 'k', fromPointId: 'j3-1', toBlockId: 'x', toPointId: 'p' },
      { id: 'b', fromBlockId: 'x', fromPointId: 'p', toBlockId: 'k', toPointId: 'j1-2' },
      { id: 'c', fromBlockId: 'k', fromPointId: 'gone', toBlockId: 'x', toPointId: 'p' },
      { id: 'other', fromBlockId: 'x', fromPointId: 'p', toBlockId: 'y', toPointId: 'q' },
    ];
    const result = reattachWires(wires, 'k', points);
    expect(result.removed.map((w) => w.id)).toEqual(['c']);
    expect(result.wires.find((w) => w.id === 'a')).toMatchObject({ fromPointId: hallPort.id, fromInternalPinId: 'j3-1' });
    expect(result.wires.find((w) => w.id === 'b')).toMatchObject({ toPointId: j1Port.id, toInternalPinId: 'j1-2' });
    expect(result.wires.find((w) => w.id === 'other')).toBe(wires[3]);
    expect(hallPort.internalPinIds).toContain('j3-1');
  });
});

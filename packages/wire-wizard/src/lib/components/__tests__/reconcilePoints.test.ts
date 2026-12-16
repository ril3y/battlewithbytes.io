import { generateComponent } from '../../component-library';
import type { ConnectionPoint } from '../../core/types';
import { reconcilePoints, reattachWires, recordOverrides } from '../reconcilePoints';
import { canOpenPinout } from '../../pinout/pinoutTarget';
import type { Block, Wire } from '../../core/types';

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
    const edit = { label: 'My label', color: '#123456' };
    const edited = fresh.map((p, i) => (i === 0 ? { ...p, ...edit, ...recordOverrides(p, edit) } : p));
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

describe('user edits versus generator changes', () => {
  const lib = (label: string, voltage: number) => [{ id: 'g', label, voltage, x: 0, y: 0, type: 'power' as const }];

  it('an unedited pin follows the generator when its defaults change', () => {
    const saved = reconcilePoints(lib('Old name', 5));
    const [updated] = reconcilePoints(lib('New name', 12), saved, lib('New name', 12));
    expect(updated).toMatchObject({ label: 'New name', voltage: 12 });
    expect(updated.overrides).toBeUndefined();
  });

  it('an edited field survives, the others follow the generator', () => {
    const [saved] = reconcilePoints(lib('Old name', 5));
    const edited = { ...saved, label: 'Mine', ...recordOverrides(saved, { label: 'Mine' }) };
    const [updated] = reconcilePoints(lib('New name', 12), [edited], lib('New name', 12));
    expect(updated).toMatchObject({ label: 'Mine', voltage: 12, overrides: ['label'] });
  });

  it('records nothing for hand-made points or unchanged values', () => {
    const [saved] = reconcilePoints(lib('A', 5));
    expect(recordOverrides(saved, { label: 'A', x: 3 })).toEqual({});
    expect(recordOverrides({ ...saved, isGenerated: false }, { label: 'B' })).toEqual({});
  });

  it('follows a generator that renamed a point id and declared the old one', () => {
    const saved = reconcilePoints(lib('A', 5)).map((p) => ({ ...p, id: 'dup_1' }));
    const renamed = [{ id: 'g2', legacyIds: ['g'], label: 'A', x: 0, y: 0, type: 'power' as const }];
    expect(reconcilePoints(renamed, saved)[0]).toMatchObject({ id: 'dup_1', generatorId: 'g2' });
  });

  it('a pin relabelled before edits were tracked keeps its label, unless it is the old generated one', () => {
    const old: ConnectionPoint[] = [
      { id: 'hall-a', label: 'my signal', x: 0, y: 0, color: '#fff', isGenerated: true },
      { id: 'j1-1', label: 'J1-1', x: 0, y: 0, color: '#fff', isGenerated: true },
    ];
    const g = gen('kelly-kls');
    const points = reconcilePoints(g, old, g);
    expect(points.find((p) => p.id === 'hall-a')).toMatchObject({ label: 'my signal', overrides: ['label'] });
    expect(points.find((p) => p.id === 'j1-1')!.label).toBe('White FWD');
  });

  it('an explicit edit on an old pin does not hide its custom label', () => {
    const g = gen('kelly-kls');
    const pin: ConnectionPoint = { id: 'hall-a', label: 'my hall', x: 0, y: 0, color: '#fff', isGenerated: true };
    const recolored = { ...pin, color: '#123456', ...recordOverrides(pin, { color: '#123456' }) };
    const updated = reconcilePoints(g, [recolored], g).find((p) => p.id === 'hall-a')!;
    expect(updated).toMatchObject({ label: 'my hall', color: '#123456' });
    expect([...updated.overrides!].sort()).toEqual(['color', 'label']);
  });

  it('historical defaults on old pins are not treated as edits', () => {
    for (const id of ['kelly-kls', 'hub-motor']) {
      const g = gen(id);
      // An old block: old labels, one old default color everywhere, old descriptions.
      const old: ConnectionPoint[] = g
        .filter((cp) => !((cp.isBusPort || cp.hidden) && !cp.legacyIds?.length && !cp.legacyLabels?.length))
        .map((cp, i) => ({ id: `r${i}`, x: 0, y: 0, color: '#4aa3ff', description: 'old text', isGenerated: true, label: cp.legacyLabels?.[0] ?? cp.label }));
      const points = reconcilePoints(g, old, g);
      expect(points.filter((p) => p.overrides).length).toBe(0);
      expect(points.find((p) => p.id === 'r0')!.color).not.toBe('#4aa3ff');
    }
  });
});

describe('old duplicated blocks (random ids, old labels)', () => {
  // The Kelly terminals as they were before the pinout generators, duplicated.
  const g = gen('kelly-kls');
  const oldPoints = (rename?: { index: number; label: string }): ConnectionPoint[] =>
    g.filter((cp) => !cp.isBusPort).map((cp, i) => ({
      id: `random${i}`, x: cp.x, y: cp.y, color: '#fff', isGenerated: true,
      label: rename?.index === i ? rename.label : (cp.legacyLabels?.[0] ?? cp.label),
    }));

  it('pairs every terminal with original labels', () => {
    const old = oldPoints();
    const points = reconcilePoints(g, old);
    expect(old.every((ep) => points.some((p) => p.id === ep.id))).toBe(true);
  });

  it.each(['Spare', 'Black GND', 'Hall B', 'J1-1'])('a terminal renamed to another pin\'s name (%s) still pairs with its own pin', (label) => {
    const index = g.filter((cp) => !cp.isBusPort).findIndex((cp) => cp.id === 'hall-a');
    const points = reconcilePoints(g, oldPoints({ index, label }), g);
    expect(points.find((p) => p.id === `random${index}`)).toMatchObject({ generatorId: 'hall-a', label });
    const wires = [{ id: 'w', fromBlockId: 'k', fromPointId: `random${index}`, toBlockId: 'x', toPointId: 'p' }];
    const result = reattachWires(wires, 'k', points);
    expect(result.wires[0]).toMatchObject({ fromPointId: points.find((p) => p.generatorId === 'hall-bus')!.id, fromInternalPinId: `random${index}` });
  });

  it('does not guess when the old layout is not recognised', () => {
    const old = oldPoints().slice(0, 5).map((p, i) => (i === 0 ? { ...p, label: 'renamed' } : p));
    const points = reconcilePoints(g, old, g);
    expect(points.some((p) => p.id === 'random0')).toBe(false); // unpaired: caller asks before removing its wires
    expect(points.some((p) => p.id === 'random1')).toBe(true);
  });

  it('still pairs a terminal the user renamed, and keeps the name and its wire', () => {
    const index = g.filter((cp) => !cp.isBusPort).findIndex((cp) => cp.id === 'hall-a');
    const old = oldPoints({ index, label: 'my hall' });
    const points = reconcilePoints(g, old, g);
    const pin = points.find((p) => p.id === `random${index}`)!;
    expect(pin).toMatchObject({ generatorId: 'hall-a', label: 'my hall', hidden: true });
    const wires = [{ id: 'w', fromBlockId: 'k', fromPointId: `random${index}`, toBlockId: 'x', toPointId: 'p' }];
    expect(reattachWires(wires, 'k', points).removed).toEqual([]);
  });
});

describe('reattachWires: cables that become port to port', () => {
  const g = gen('kelly-kls');
  const old: ConnectionPoint[] = [
    { id: 'j1-1', label: 'J1-1', x: 0, y: 0, color: '#fff', isGenerated: true },
    { id: 'j3-1', label: 'J3-1', x: 0, y: 0, color: '#fff', isGenerated: true },
  ];
  const points = reconcilePoints(g, old);
  const port = (gid: string) => points.find((p) => p.generatorId === gid)!.id;

  it('a wire between two old terminals of one block becomes a one-conductor cable', () => {
    const wires = [{ id: 'w', color: '#ff0000', netName: 'SIG', wireGauge: '18 AWG' as const, bendPoints: [],
      fromBlockId: 'k', fromPointId: 'j1-1', toBlockId: 'k', toPointId: 'j3-1' }];
    const [w] = reattachWires(wires, 'k', points).wires;
    expect(w).toMatchObject({ fromPointId: port('j1-bus'), toPointId: port('hall-bus') });
    expect(w.conductors).toEqual([{ id: 'cond_w', fromInternalPinId: 'j1-1', toInternalPinId: 'j3-1', color: '#ff0000', netName: 'SIG', gauge: '18 AWG' }]);
    expect('fromInternalPinId' in w || 'toInternalPinId' in w).toBe(false);
  });

  it('the same happens when two blocks are updated one after the other', () => {
    const first = reattachWires(
      [{ id: 'w', color: '#00ff00', bendPoints: [], fromBlockId: 'k1', fromPointId: 'j1-1', toBlockId: 'k2', toPointId: 'j3-1' }],
      'k1', points, [{ id: 'k2', connectionPoints: old }],
    ).wires;
    expect(first[0]).toMatchObject({ fromInternalPinId: 'j1-1' });
    expect(first[0].conductors).toBeUndefined();
    const second = reattachWires(first, 'k2', points, [{ id: 'k1', connectionPoints: points }]).wires;
    expect(second[0].conductors).toEqual([{ id: 'cond_w', fromInternalPinId: 'j1-1', toInternalPinId: 'j3-1', color: '#00ff00' }]);
  });

  it('does not invent conductors on a cable that was already port to port', () => {
    const wires = [{ id: 'w', color: '#000', bendPoints: [], fromBlockId: 'k', fromPointId: port('j1-bus'), toBlockId: 'k', toPointId: port('hall-bus') }];
    expect(reattachWires(wires, 'k', points).wires[0]).toBe(wires[0]);
  });
});

describe('canOpenPinout', () => {
  const blocks = [
    { id: 'a', connectionPoints: [{ id: 'bus', isBusPort: true }, { id: 'pin' }] },
    { id: 'b', connectionPoints: [{ id: 'pin' }] },
  ] as unknown as Block[];
  const wire = (w: Partial<Wire>) => ({ id: 'w', color: '#000', bendPoints: [], ...w }) as Wire;

  it('needs both ends attached and one of them a bus port', () => {
    expect(canOpenPinout(wire({ fromBlockId: 'a', fromPointId: 'bus', toBlockId: 'b', toPointId: 'pin' }), blocks)).toBe(true);
    expect(canOpenPinout(wire({ fromBlockId: 'a', fromPointId: 'pin', toBlockId: 'b', toPointId: 'pin' }), blocks)).toBe(false);
    expect(canOpenPinout(wire({ fromBlockId: 'a', fromPointId: 'bus', toLooseX: 1, toLooseY: 1 }), blocks)).toBe(false);
    expect(canOpenPinout(wire({ fromBlockId: 'a', fromPointId: 'bus', toBlockId: 'gone', toPointId: 'pin' }), blocks)).toBe(false);
    expect(canOpenPinout(undefined, blocks)).toBe(false);
  });
});

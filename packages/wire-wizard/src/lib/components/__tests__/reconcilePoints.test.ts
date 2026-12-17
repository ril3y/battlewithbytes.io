import { generateComponent } from '../../component-library';
import type { ConnectionPoint } from '../../core/types';
import { reconcilePoints, reattachWires, recordOverrides } from '../reconcilePoints';
import { upgradeDiagramGeometry } from '../upgradeGeometry';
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
    const existing: ConnectionPoint[] = [1, 2, 3].map((n) => ({ id: `old${n}`, label: 'GND', x: 0, y: 0, color: '#000', isGenerated: true }));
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

describe('old duplicated blocks (copy ids, old labels)', () => {
  // The Kelly terminals as they were before the pinout generators, on a copy:
  // ids are `<block>_pt_<position in the original>`, as duplicating makes them.
  const g = gen('kelly-kls');
  const layout = g.filter((cp) => !cp.isBusPort);
  const at = (gid: string) => layout.findIndex((cp) => cp.id === gid);
  const pid = (gid: string) => `copy_pt_${at(gid)}`;
  const oldPoints = (rename: Record<string, string> = {}): ConnectionPoint[] =>
    layout.map((cp, i) => ({
      id: `copy_pt_${i}`, x: cp.x, y: cp.y, color: '#fff', isGenerated: true,
      label: rename[cp.id] ?? cp.legacyLabels?.[0] ?? cp.label,
    }));
  const wireOn = (gid: string) => [{ id: 'w', fromBlockId: 'k', fromPointId: pid(gid), toBlockId: 'x', toPointId: 'p' }];
  const landsOn = (points: ConnectionPoint[], wires: ReturnType<typeof wireOn>) => {
    const [w] = reattachWires(wires, 'k', points).wires;
    return w && { port: points.find((p) => p.id === w.fromPointId)?.generatorId, pin: points.find((p) => p.id === (w as { fromInternalPinId?: string }).fromInternalPinId)?.generatorId };
  };

  it('pairs every terminal with original labels', () => {
    const old = oldPoints();
    const points = reconcilePoints(g, old, g);
    expect(old.every((ep) => points.some((p) => p.id === ep.id))).toBe(true);
    expect(points.find((p) => p.id === pid('hall-a'))!.generatorId).toBe('hall-a');
  });

  it.each(['my hall', 'Spare', 'Black GND', 'Hall B', 'J1-1'])('a terminal renamed to %s still pairs with its own pin and keeps its wire', (label) => {
    const points = reconcilePoints(g, oldPoints({ 'hall-a': label }), g);
    expect(points.find((p) => p.id === pid('hall-a'))).toMatchObject({ generatorId: 'hall-a', label, hidden: true });
    expect(landsOn(points, wireOn('hall-a'))).toEqual({ port: 'hall-bus', pin: 'hall-a' });
  });

  it('a removed terminal and an added hand-made point do not shift the others', () => {
    const handMade: ConnectionPoint = { id: 'mine', x: 1, y: 1, label: 'Extra', color: '#fff' };
    const old = [...oldPoints().filter((ep) => ep.id !== pid('j1-1')), handMade];
    expect(old.length).toBe(layout.length); // same count as an intact block
    const points = reconcilePoints(g, old, g);
    expect(landsOn(points, wireOn('hall-a'))).toEqual({ port: 'hall-bus', pin: 'hall-a' });
    expect(points.find((p) => p.id === 'mine')).toEqual(handMade);
    expect(points.find((p) => p.generatorId === 'j1-1')!.id).toBe('j1-1'); // regenerated fresh
  });

  it('a terminal removed after copying plus a colliding rename still lands on the right pin', () => {
    const old = oldPoints({ 'hall-a': 'Spare' }).filter((ep) => ep.id !== pid('j1-8'));
    expect(landsOn(reconcilePoints(g, old, g), wireOn('hall-a'))).toEqual({ port: 'hall-bus', pin: 'hall-a' });
  });

  it('when the last terminal is gone, a renamed pin is left for the user to confirm', () => {
    const last = layout[layout.length - 1].id;
    const old = oldPoints({ 'hall-a': 'Spare' }).filter((ep) => ep.id !== pid(last));
    const points = reconcilePoints(g, old, g);
    expect(reattachWires(wireOn('hall-a'), 'k', points).removed.map((w) => w.id)).toEqual(['w']);
    expect(landsOn(reconcilePoints(g, oldPoints().filter((ep) => ep.id !== pid(last)), g), wireOn('hall-a'))).toEqual({ port: 'hall-bus', pin: 'hall-a' });
  });

  it.each(layout.map((cp) => cp.id))('a terminal (%s) removed before the block was copied does not shift the rest', (removedId) => {
    // Copying renumbers what is left, so later ids no longer match the layout.
    const old = oldPoints().filter((_ep, i) => layout[i].id !== removedId).map((ep, i) => ({ ...ep, id: `copy_pt_${i}` }));
    const labelOf = new Map(oldPoints().map((ep, i) => [layout[i].id, ep.label]));
    const points = reconcilePoints(g, old, g);
    for (const ep of old) {
      const paired = points.find((p) => p.id === ep.id);
      if (paired) expect(labelOf.get(paired.generatorId!)).toBe(ep.label); // never on another pin's slot
    }
    // Unique labels are all recovered; repeated ones (Spare, Black GND) may be left for the user.
    const hall = old.find((ep) => ep.label === 'J3-2');
    if (hall) expect(points.find((p) => p.id === hall.id)?.generatorId).toBe('hall-b');
  });

  it.each([
    ['j2-9', 'Spare'],     // the new label agrees with the slot the shifted id points at
    ['j1-1', 'White FWD'], // the new label is the unique label of the removed pin
    ['j2-9', 'my hall'],
  ])('removing %s before copying and renaming J3-1 to "%s" never reroutes its wire', (removedId, label) => {
    const keptLayout = layout.filter((cp) => cp.id !== removedId);
    const old = oldPoints({ 'hall-a': label }).filter((_ep, i) => layout[i].id !== removedId).map((ep, i) => ({ ...ep, id: `copy_pt_${i}` }));
    const renamed = `copy_pt_${keptLayout.findIndex((cp) => cp.id === 'hall-a')}`;
    const points = reconcilePoints(g, old, g);
    const paired = points.find((p) => p.id === renamed);
    if (paired) expect(paired.generatorId).toBe('hall-a');
    const wires = [{ id: 'w', fromBlockId: 'k', fromPointId: renamed, toBlockId: 'x', toPointId: 'p' }];
    const result = reattachWires(wires, 'k', points);
    if (result.removed.length === 0) {
      expect(points.find((p) => p.id === result.wires[0].fromPointId)!.generatorId).toBe('hall-bus');
    }
  });

  it('every pairing on a shifted, renamed copy is either the original pin or none', () => {
    // Sweep: remove each terminal before copying, rename each other terminal to each known label.
    const labels = ['Spare', 'Black GND', 'White FWD', 'J1-1', 'Hall B'];
    for (const removed of layout) {
      const kept = layout.filter((cp) => cp.id !== removed.id);
      for (const victim of [kept[0], kept[Math.floor(kept.length / 2)], kept[kept.length - 1]]) {
        for (const label of labels) {
          const old = oldPoints({ [victim.id]: label }).filter((_ep, i) => layout[i].id !== removed.id).map((ep, i) => ({ ...ep, id: `copy_pt_${i}` }));
          const points = reconcilePoints(g, old, g);
          kept.forEach((cp, i) => {
            const paired = points.find((p) => p.id === `copy_pt_${i}`);
            if (paired && paired.generatorId !== cp.id) {
              throw new Error(`removed ${removed.id}, ${victim.id} renamed "${label}": ${cp.id} paired as ${paired.generatorId}`);
            }
          });
        }
      }
    }
  });

  it('pairs the last point with the last slot, and only then', () => {
    // Ids that carry no position, one terminal renamed to a label three other pins have.
    const old = oldPoints({ 'hall-a': 'Spare' }).map((ep, i) => ({ ...ep, id: `opaque${i}x` }));
    const points = reconcilePoints(g, old, g);
    const renamed = `opaque${at('hall-a')}x`;
    // Everything else pairs by label, leaving one point for one slot.
    expect(points.find((p) => p.id === renamed)).toMatchObject({ generatorId: 'hall-a', label: 'Spare' });
    expect(points.find((p) => p.generatorId === 'hall-b')!.id).toBe(`opaque${at('hall-b')}x`);
    // With a second gap there is no longer one answer, so it is left alone.
    const gappy = old.filter((ep) => ep.id !== `opaque${at('b-plus')}x`);
    const unsure = reconcilePoints(g, gappy, g);
    expect(unsure.some((p) => p.id === renamed)).toBe(false);
    const wires = [{ id: 'w', fromBlockId: 'k', fromPointId: renamed, toBlockId: 'x', toPointId: 'p' }];
    expect(reattachWires(wires, 'k', unsure).removed.map((w) => w.id)).toEqual(['w']); // caller asks first
  });

  it('does not trust copy positions on a block that was rearranged before copying', () => {
    // Same pins, but their copy numbers are off by one against the layout.
    const all = oldPoints();
    const old = all.map((ep, i) => ({ ...ep, id: `copy_pt_${(i + 1) % all.length}` }));
    const points = reconcilePoints(g, old, g);
    const hallA = points.find((p) => p.generatorId === 'hall-a')!;
    expect(old.find((ep) => ep.id === hallA.id)!.label).toBe('J3-1'); // paired by its label instead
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

describe('the bundled demo diagram (saved before the pinout generators)', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const saved = require('../../../../../../apps/web/src/app/tools/wire-wizard/demo-diagram.json') as { blocks: Block[]; wires: Wire[] };
  // As the app loads it: components saved with an older layout laid out again.
  const demo = upgradeDiagramGeometry(saved);

  it('updating each Kelly and hub motor keeps every wire and infers no edits', () => {
    let wires = demo.wires;
    const targets = demo.blocks.filter((b) => b.componentType === 'kelly-kls' || b.componentType === 'hub-motor');
    expect(targets.length).toBe(4);
    for (const block of targets) {
      const g = generateComponent(block.componentType!, block.componentConfig ?? {}).connectionPoints;
      const points = reconcilePoints(g, block.connectionPoints, g);
      const result = reattachWires(wires, block.id, points, demo.blocks);
      expect(result.removed).toEqual([]);
      expect(points.filter((p) => p.overrides).length).toBe(0);
      expect(block.connectionPoints.every((ep) => points.some((p) => p.id === ep.id))).toBe(true);
      wires = result.wires;
    }
  });

  it('an unchanged update of a mirrored block leaves every terminal where it was', () => {
    const mirrored = demo.blocks.filter((b) => b.componentType === 'hub-motor' && b.flipH);
    expect(mirrored.length).toBeGreaterThan(0);
    for (const block of mirrored) {
      const { connectionPoints: g, dimensions } = generateComponent(block.componentType!, block.componentConfig ?? {});
      const points = reconcilePoints(g, block.connectionPoints, g, { flipH: block.flipH, flipV: block.flipV, size: dimensions, baselineSize: dimensions });
      for (const ep of block.connectionPoints) {
        expect(points.find((p) => p.id === ep.id)).toMatchObject({ x: ep.x, y: ep.y });
      }
    }
  });

  it('on a mirrored hub motor, a shifted and renamed terminal never becomes a new hidden pin', () => {
    const block = demo.blocks.find((b) => b.componentType === 'hub-motor' && b.flipH)!;
    const { connectionPoints: g, dimensions } = generateComponent('hub-motor', block.componentConfig ?? {});
    const flip = { flipH: true, size: dimensions, baselineSize: dimensions };
    const labels = ['Hall B', 'GND', '+5V', 'Phase U', 'Harness 1', 'Brake', 'my pin'];
    block.connectionPoints.forEach((removed, r) => {
      const kept = block.connectionPoints.filter((_ep, i) => i !== r);
      kept.forEach((victim, v) => {
        for (const label of labels) {
          const old = kept.map((ep, i) => ({ ...ep, id: `copy_pt_${i}`, label: i === v ? label : ep.label }));
          const original = reconcilePoints(g, block.connectionPoints, g, flip);
          const points = reconcilePoints(g, old, g, flip);
          kept.forEach((ep, i) => {
            const paired = points.find((p) => p.id === `copy_pt_${i}`);
            const truth = original.find((p) => p.id === ep.id)!.generatorId;
            if (paired && paired.generatorId !== truth) {
              throw new Error(`removed ${removed.label}, ${victim.label} renamed "${label}": ${ep.label} paired as ${paired.generatorId}, was ${truth}`);
            }
          });
        }
      });
    });
  });
});

describe('mirrored blocks', () => {
  const lib = [
    { id: 'a', label: 'A', x: 10, y: 20, type: 'signal' as const },
    { id: 'b', label: 'B', x: 30, y: 5, type: 'signal' as const },
  ];

  it.each([
    [{ flipH: true }, [[90, 20], [70, 5]]],
    [{ flipV: true }, [[10, 30], [30, 45]]],
    [{ flipH: true, flipV: true }, [[90, 30], [70, 45]]],
    [{}, [[10, 20], [30, 5]]],
  ])('places generated points in the block\'s coordinates for %p', (flip, expected) => {
    const points = reconcilePoints(lib, [], [], { ...flip, size: { width: 100, height: 50 } });
    expect(points.map((p) => [p.x, p.y])).toEqual(expected);
  });

  it('mirrors by the new size when the component grows', () => {
    const saved = reconcilePoints(lib, [], [], { flipH: true, size: { width: 100, height: 50 } });
    const bigger = lib.map((cp) => ({ ...cp, x: cp.x * 2 }));
    const points = reconcilePoints(bigger, saved, lib, { flipH: true, size: { width: 200, height: 50 }, baselineSize: { width: 100, height: 50 } });
    expect(points.map((p) => [p.id, p.x])).toEqual([['a', 180], ['b', 140]]);
  });

  it('checks coordinates in the mirrored frame', () => {
    // An old point sitting exactly on mirrored A cannot be paired as B by label.
    const old: ConnectionPoint[] = [{ id: 'copy_pt_0', label: 'B', x: 90, y: 20, color: '#fff', isGenerated: true }];
    const flip = { flipH: true, size: { width: 100, height: 50 }, baselineSize: { width: 100, height: 50 } };
    expect(reconcilePoints(lib, old, lib, flip).some((p) => p.id === 'copy_pt_0')).toBe(false);
  });
});

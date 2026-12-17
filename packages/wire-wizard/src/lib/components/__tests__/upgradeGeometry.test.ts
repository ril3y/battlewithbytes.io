import type { Block, Wire } from '../../core/types';
import type { ConnectionPointDefinition } from '../../component-library/types';
import {
  COMPONENT_GEOMETRY_VERSION,
  GEOMETRY_CHANGES,
  generateComponentGeometry,
  getAllComponents,
  getComponent,
} from '../../component-library';
import { findElectricallyConnectedWires } from '../../wires/wireUtils';
import { reconcilePoints } from '../reconcilePoints';
import { refreshBlockGeometry, upgradeDiagramGeometry } from '../upgradeGeometry';

const pt = (id: string, x: number, y: number): ConnectionPointDefinition => ({ id, label: id, x, y, type: 'power' });

/** A block as an older version saved it: no layout version, the old numbers. */
function savedBlock(
  componentType: string,
  size: { width: number; height: number },
  points: ConnectionPointDefinition[],
  extra: Partial<Block> = {},
): Block {
  return {
    id: 'b1',
    x: 100,
    y: 100,
    ...size,
    label: componentType,
    color: '#ffffff',
    shape: 'rectangle',
    connectionPoints: reconcilePoints(points),
    svgComponent: 'generated',
    svgViewBox: `0 0 ${size.width} ${size.height}`,
    componentConfig: {},
    componentType,
    rotation: 0,
    ...extra,
  };
}

// The LED indicator before its leads were put on the grid.
const oldLed = (extra: Partial<Block> = {}) =>
  savedBlock('led-indicator', { width: 40, height: 40 }, [pt('anode', 12, 40), pt('cathode', 28, 40)], extra);

const wire = (extra: Partial<Wire>): Wire => ({ id: 'w1', color: '#f00', bendPoints: [], ...extra });
const fromAnode = (extra: Partial<Wire>) => wire({ fromBlockId: 'b1', fromPointId: 'anode', toLooseX: 300, toLooseY: 200, ...extra });

const xy = (block: Block) => Object.fromEntries(block.connectionPoints.map((p) => [p.id, [p.x, p.y]]));

describe('refreshBlockGeometry', () => {
  it('moves the wire points of an older block to where the generator now puts them', () => {
    const next = refreshBlockGeometry(oldLed())!;
    expect(xy(next)).toEqual({ anode: [10, 40], cathode: [30, 40] });
    expect(next.geometryVersion).toBe(COMPONENT_GEOMETRY_VERSION);
    expect([next.x, next.y, next.width, next.height]).toEqual([100, 100, 40, 40]);
  });

  it('keeps everything about a point except where it is', () => {
    const block = oldLed();
    block.connectionPoints[0] = { ...block.connectionPoints[0], id: 'kept-id', label: 'Lamp +', color: '#123456', overrides: ['label', 'color'] };
    const next = refreshBlockGeometry(block)!;
    expect(next.connectionPoints[0]).toEqual({ ...block.connectionPoints[0], x: 10, y: 40 });
  });

  it('takes a new size about the same centre, on the grid', () => {
    const studs = Array.from({ length: 6 }, (_, i) => pt(`stud-${i + 1}`, 38 + i * 32, 28));
    const next = refreshBlockGeometry(savedBlock('power-bus-bar', { width: 236, height: 56 }, studs))!;
    expect([next.x, next.y, next.width, next.height]).toEqual([110, 100, 220, 60]);
    expect(next.svgViewBox).toBe('0 0 220 60');
    expect(next.connectionPoints.map((p) => [p.id, p.x, p.y])).toEqual(
      Array.from({ length: 6 }, (_, i) => [`stud-${i + 1}`, 35 + i * 30, 30]),
    );
  });

  it('mirrors the new positions for a mirrored block', () => {
    const next = refreshBlockGeometry(oldLed({ flipH: true, connectionPoints: reconcilePoints([pt('anode', 28, 40), pt('cathode', 12, 40)]) }))!;
    expect(xy(next)).toEqual({ anode: [30, 40], cathode: [10, 40] });
  });

  it('leaves a hand-made point where it is', () => {
    const block = oldLed();
    block.connectionPoints.push({ id: 'mine', x: 33, y: 7, label: 'tap', color: '#fff' });
    const next = refreshBlockGeometry(block)!;
    expect(next.connectionPoints[2]).toBe(block.connectionPoints[2]);
  });

  it('only stamps a block whose component is laid out as before, hand-moved points and all', () => {
    const layout = generateComponentGeometry('relay', {});
    const block = savedBlock('relay', layout.dimensions, layout.connectionPoints);
    block.connectionPoints[0] = { ...block.connectionPoints[0], x: 47.3, y: 96.1 };
    const next = refreshBlockGeometry(block)!;
    expect(next).toEqual({ ...block, geometryVersion: COMPONENT_GEOMETRY_VERSION });
    expect(next.connectionPoints).toBe(block.connectionPoints);
  });

  it('lays out a scaled block of any component: scaling itself changed', () => {
    // A relay at 70% was 70 x 70 with its points at 35 and 24.5.
    const block = savedBlock(
      'relay',
      { width: 70, height: 70 },
      [pt('term-30', 35, 70), pt('term-87', 35, 0), pt('term-85', 0, 35), pt('term-86', 70, 35), pt('term-87a', 24.5, 24.5)],
      { componentConfig: { scale: 0.7 } },
    );
    expect(xy(refreshBlockGeometry(block)!)).toMatchObject({ 'term-30': [35, 70], 'term-87a': [25, 25] });
  });

  // The block gets 16 narrower. Clamping these two into it would put both
  // on its edge, on one spot.
  it('leaves a block alone when a hand-made point would be left outside it', () => {
    const studs = Array.from({ length: 6 }, (_, i) => pt(`stud-${i + 1}`, 38 + i * 32, 28));
    const block = savedBlock('power-bus-bar', { width: 236, height: 56 }, studs);
    block.connectionPoints.push({ id: 'tap-1', x: 225, y: 20, label: 'tap', color: '#fff' }, { id: 'tap-2', x: 235, y: 20, label: 'tap', color: '#fff' });
    expect(refreshBlockGeometry(block)).toBeNull();
  });

  it('leaves a block alone when a point would land on another', () => {
    const block = oldLed();
    block.connectionPoints.push({ id: 'tap', x: 10, y: 40, label: 'tap', color: '#fff' });
    expect(refreshBlockGeometry(block)).toBeNull();
  });

  // The same number of spots before and after, but not the same ones: the
  // anode leaves the first tap and the cathode lands on the second.
  it('leaves a block alone when a point would land on another as a different pair comes apart', () => {
    const block = oldLed();
    block.connectionPoints.push({ id: 'tap-1', x: 12, y: 40, label: 'tap', color: '#fff' }, { id: 'tap-2', x: 30, y: 40, label: 'tap', color: '#fff' });
    expect(refreshBlockGeometry(block)).toBeNull();
  });

  // The registry draws these at 1, so nothing about the block changed.
  it.each([0, -1, NaN, 'big', null, true, {}, { toString: null }])('only stamps an unchanged component saved with scale %p', (scale) => {
    const layout = generateComponentGeometry('ground-symbol', {});
    const block = savedBlock('ground-symbol', layout.dimensions, layout.connectionPoints, { componentConfig: { scale } });
    block.connectionPoints[0] = { ...block.connectionPoints[0], x: 5 };
    expect(refreshBlockGeometry(block)).toEqual({ ...block, geometryVersion: COMPONENT_GEOMETRY_VERSION });
  });

  it('does not fail on a changed component saved with a scale that is not a number', () => {
    expect(xy(refreshBlockGeometry(oldLed({ componentConfig: { scale: { toString: null } } }))!)).toEqual({ anode: [10, 40], cathode: [30, 40] });
  });

  it('does not touch a block with a point the generator does not have', () => {
    const block = oldLed();
    block.connectionPoints.push({ ...block.connectionPoints[0], id: 'ghost', generatorId: 'ghost' });
    expect(refreshBlockGeometry(block)).toBeNull();
  });

  it('never adds a point the block was saved without', () => {
    const block = oldLed();
    block.connectionPoints.splice(1, 1);
    expect(xy(refreshBlockGeometry(block)!)).toEqual({ anode: [10, 40] });
  });

  // Saved when each signal was its own terminal; the generator now keeps
  // them as hidden pins behind one port, all at the port's position.
  it('leaves a terminal alone that the generator has since folded into a port', () => {
    const block = savedBlock('kelly-kls', { width: 260, height: 200 }, [pt('b-plus', 100, 50), pt('j1-1', 22, 131)]);
    const next = refreshBlockGeometry(block)!;
    expect(xy(next)).toEqual({ 'b-plus': [100, 50], 'j1-1': [22, 131] });
    expect(next.connectionPoints.every((p) => !p.hidden)).toBe(true);
  });

  it.each([
    ['is already at the current layout', oldLed({ geometryVersion: COMPONENT_GEOMETRY_VERSION })],
    ['is not a library component', oldLed({ componentType: undefined })],
    ['names a component that does not exist', oldLed({ componentType: 'no-such-part' })],
    ['is a custom drawing', oldLed({ componentType: 'custom-svg' })],
  ])('skips a block that %s', (_why, block) => {
    expect(refreshBlockGeometry(block)).toBeNull();
  });

  // Pairing has to work for every component, bus ports and hidden pins
  // included, or its blocks would never be brought up to date.
  it.each(getAllComponents().map((c) => c.metadata.id).filter((id) => id !== 'custom-svg'))(
    'finds nothing to move in a %s that is already laid out as today',
    (id) => {
      const layout = generateComponentGeometry(id, {});
      const block = savedBlock(id, layout.dimensions, layout.connectionPoints);
      const next = refreshBlockGeometry(block)!;
      expect(next).not.toBeNull();
      expect({ ...next, geometryVersion: undefined }).toEqual({ ...block, geometryVersion: undefined });
    },
  );
});

describe('GEOMETRY_CHANGES', () => {
  it('names real components, under versions that exist', () => {
    for (const [version, ids] of Object.entries(GEOMETRY_CHANGES)) {
      expect(Number(version)).toBeGreaterThan(1);
      expect(Number(version)).toBeLessThanOrEqual(COMPONENT_GEOMETRY_VERSION);
      for (const id of ids) expect(getComponent(id)?.metadata.id).toBe(id);
    }
    expect(GEOMETRY_CHANGES[COMPONENT_GEOMETRY_VERSION]).toBeDefined();
  });
});

describe('upgradeDiagramGeometry', () => {
  it('returns the same object when nothing is due', () => {
    const data = { blocks: [oldLed({ geometryVersion: COMPONENT_GEOMETRY_VERSION })], wires: [fromAnode({})] };
    expect(upgradeDiagramGeometry(data)).toBe(data);
  });

  it('is finished after one pass', () => {
    const once = upgradeDiagramGeometry({ blocks: [oldLed()], wires: [fromAnode({ bendPoints: [{ x: 115, y: 200 }] })] });
    expect(upgradeDiagramGeometry(once)).toBe(once);
  });

  it('keeps fields it does not know about', () => {
    const data = { blocks: [oldLed()], wires: [], busGroups: { a: { name: 'A' } }, version: '1.0' };
    expect(upgradeDiagramGeometry(data)).toMatchObject({ busGroups: data.busGroups, version: '1.0' });
  });

  // The anode was at x = 112 and is now at 110. A corner placed under it
  // could only ever be at 110 or 115.
  it('brings the corner under a moved point into line with it', () => {
    const out = upgradeDiagramGeometry({ blocks: [oldLed()], wires: [fromAnode({ bendPoints: [{ x: 115, y: 200 }] })] });
    expect(out.wires[0].bendPoints).toEqual([{ x: 110, y: 200 }]);
  });

  it('does the same at the far end of a wire', () => {
    const w = wire({ fromLooseX: 300, fromLooseY: 200, toBlockId: 'b1', toPointId: 'anode', bendPoints: [{ x: 300, y: 260 }, { x: 115, y: 260 }] });
    const out = upgradeDiagramGeometry({ blocks: [oldLed()], wires: [w] });
    expect(out.wires[0].bendPoints).toEqual([{ x: 300, y: 260 }, { x: 110, y: 260 }]);
  });

  it('moves corners stacked in one line together', () => {
    const bendPoints = [{ x: 115, y: 200 }, { x: 115, y: 260 }, { x: 300, y: 260 }];
    const out = upgradeDiagramGeometry({ blocks: [oldLed()], wires: [fromAnode({ bendPoints, toLooseY: 400 })] });
    expect(out.wires[0].bendPoints).toEqual([{ x: 110, y: 200 }, { x: 110, y: 260 }, { x: 300, y: 260 }]);
  });

  // Where a wire joins another, the editor splits the host in two at the
  // junction: three wire ends then share its coordinates.
  describe('a T-junction on the run', () => {
    const upper = () => wire({ id: 'a', fromBlockId: 'b1', fromPointId: 'anode', toJunctionX: 115, toJunctionY: 150 });
    const lower = () => wire({ id: 'b', fromJunctionX: 115, fromJunctionY: 150, toLooseX: 300, toLooseY: 200, bendPoints: [{ x: 115, y: 200 }] });
    const branch = () => wire({ id: 'c', fromLooseX: 400, fromLooseY: 150, toJunctionX: 115, toJunctionY: 150 });

    it('moves with it, along with the rest of the run beyond it', () => {
      const out = upgradeDiagramGeometry({ blocks: [oldLed()], wires: [upper(), lower(), branch()] });
      const [a, b, c] = out.wires;
      expect([a.toJunctionX, a.toJunctionY]).toEqual([110, 150]);
      expect([b.fromJunctionX, b.fromJunctionY]).toEqual([110, 150]);
      expect(b.bendPoints).toEqual([{ x: 110, y: 200 }]);
      expect([c.toJunctionX, c.toJunctionY]).toEqual([110, 150]);
    });

    it('is left alone, and so is the run, when it belongs to other wires', () => {
      // Three wires of another net meet at (115, 150), which the LED's own
      // unsplit wire happens to pass through.
      const others = [
        wire({ id: 'p', fromLooseX: 20, fromLooseY: 150, toJunctionX: 115, toJunctionY: 150 }),
        wire({ id: 'q', fromJunctionX: 115, fromJunctionY: 150, toLooseX: 500, toLooseY: 150 }),
        wire({ id: 'r', fromJunctionX: 115, fromJunctionY: 150, toLooseX: 500, toLooseY: 90 }),
      ];
      const data = { blocks: [oldLed()], wires: [fromAnode({ bendPoints: [{ x: 115, y: 200 }] }), ...others] };
      expect(upgradeDiagramGeometry(data).wires).toBe(data.wires);
    });

    it('does not move onto a junction of another net', () => {
      // The run would land on x = 110, where three other wires already meet.
      const wires = [
        wire({ id: 'a', fromBlockId: 'b1', fromPointId: 'anode', toJunctionX: 115, toJunctionY: 170 }),
        wire({ id: 'b', fromJunctionX: 115, fromJunctionY: 170, toLooseX: 300, toLooseY: 200, bendPoints: [{ x: 115, y: 200 }] }),
        wire({ id: 'c', fromLooseX: 300, fromLooseY: 170, toJunctionX: 115, toJunctionY: 170 }),
        wire({ id: 'p', fromLooseX: 20, fromLooseY: 170, toJunctionX: 110, toJunctionY: 170 }),
        wire({ id: 'q', fromJunctionX: 110, fromJunctionY: 170, toLooseX: 110, toLooseY: 20 }),
        wire({ id: 'r', fromJunctionX: 110, fromJunctionY: 170, toLooseX: 110, toLooseY: 400 }),
      ];
      const out = upgradeDiagramGeometry({ blocks: [oldLed()], wires });
      expect(out.wires).toBe(wires);
      expect(findElectricallyConnectedWires('a', out.wires).size).toBe(3);
      expect(findElectricallyConnectedWires('p', out.wires).size).toBe(3);
    });

    it('is left alone when the run beyond it is only nearly in line', () => {
      const off = lower();
      off.bendPoints = [{ x: 117, y: 200 }];
      const data = { blocks: [oldLed()], wires: [upper(), off, branch()] };
      expect(upgradeDiagramGeometry(data).wires).toBe(data.wires);
    });

    it('is left alone when the run carries on into an end that stays put', () => {
      const data = {
        blocks: [oldLed()],
        wires: [upper(), wire({ id: 'b', fromJunctionX: 115, fromJunctionY: 150, toLooseX: 115, toLooseY: 300 }), branch()],
      };
      expect(upgradeDiagramGeometry(data).wires).toBe(data.wires);
    });
  });

  it.each([
    ['a wire with no corner', fromAnode({})],
    ['a run that was not straight to begin with', fromAnode({ bendPoints: [{ x: 160, y: 200 }] })],
    ['one straight line all the way to the other end', fromAnode({ bendPoints: [{ x: 115, y: 200 }], toLooseX: 115, toLooseY: 300 })],
    ['a wire bundled into a bus', fromAnode({ bendPoints: [{ x: 115, y: 200 }], busGroupId: 'bus-1' })],
    ['a wire on a point that did not move', wire({ fromBlockId: 'other', fromPointId: 'p', toLooseX: 300, toLooseY: 200, bendPoints: [{ x: 115, y: 200 }] })],
  ])('leaves %s alone', (_what, w) => {
    const data = { blocks: [oldLed()], wires: [w] };
    expect(upgradeDiagramGeometry(data).wires).toBe(data.wires);
  });

  describe('a block that changes size', () => {
    // 236 wide before, 220 now: anywhere from x = 100 to 116 is inside the
    // space it took up. Stud 1 was at x = 138.
    const oldBar = () => savedBlock(
      'power-bus-bar',
      { width: 236, height: 56 },
      Array.from({ length: 6 }, (_, i) => pt(`stud-${i + 1}`, 38 + i * 32, 28)),
    );
    const fromStud = (extra: Partial<Wire>) => wire({ fromBlockId: 'b1', fromPointId: 'stud-1', ...extra });

    it('stays centred when no wire says otherwise', () => {
      const out = upgradeDiagramGeometry({ blocks: [oldBar()], wires: [] });
      expect([out.blocks[0].x, out.blocks[0].y]).toEqual([110, 100]);
    });

    it('settles where a wire with no corner runs straight', () => {
      const out = upgradeDiagramGeometry({ blocks: [oldBar()], wires: [fromStud({ toLooseX: 140, toLooseY: 400 })] });
      expect(out.blocks[0].x).toBe(105);
      expect(out.blocks[0].connectionPoints[0].x + out.blocks[0].x).toBe(140);
    });

    it('never leaves the space it used to take up', () => {
      const out = upgradeDiagramGeometry({ blocks: [oldBar()], wires: [fromStud({ toLooseX: 200, toLooseY: 400 })] });
      expect(out.blocks[0].x).toBe(110);
    });

    // Sizes in a file are only known to be finite numbers.
    it.each([1e6, 1e20, -1e20])('does not go searching when the saved width is %p', (width) => {
      const block = { ...oldBar(), width };
      const out = upgradeDiagramGeometry({ blocks: [block], wires: [fromStud({ toLooseX: 140, toLooseY: 400 })] });
      expect(out.blocks[0].width).toBe(220);
      expect(Number.isFinite(out.blocks[0].x)).toBe(true);
    });

    it('lets a wire with a corner follow instead', () => {
      const out = upgradeDiagramGeometry({
        blocks: [oldBar()],
        wires: [fromStud({ bendPoints: [{ x: 140, y: 300 }], toLooseX: 400, toLooseY: 300 })],
      });
      expect(out.blocks[0].x).toBe(110);
      expect(out.wires[0].bendPoints).toEqual([{ x: 145, y: 300 }]);
    });
  });

  it('never changes the diagram it was given', () => {
    const data = { blocks: [oldLed()], wires: [fromAnode({ bendPoints: [{ x: 115, y: 200 }] })] };
    const before = JSON.stringify(data);
    upgradeDiagramGeometry(data);
    expect(JSON.stringify(data)).toBe(before);
  });
});

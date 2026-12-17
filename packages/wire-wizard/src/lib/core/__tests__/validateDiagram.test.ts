import * as fs from 'fs';
import * as path from 'path';
import { parseDiagram, parseDiagramJson, DiagramValidationError } from '../validateDiagram';
import { DEFAULT_BLOCKS } from '../constants';

// The bundled demo on /tools/wire-wizard is the largest real diagram we have.
const DEMO_PATH = path.resolve(__dirname, '../../../../../../apps/web/src/app/tools/wire-wizard/demo-diagram.json');

function validDiagram() {
  return {
    version: '1.0',
    blocks: [
      {
        id: 'b1', x: 0, y: 0, width: 100, height: 50, label: 'Battery', color: '#333', shape: 'rectangle',
        connectionPoints: [{ id: 'p1', x: 0, y: 25, label: '+', color: '#f00', shape: 'ring' }],
        componentType: 'bus-bar', componentConfig: { numberOfLugs: 4 },
      },
    ],
    wires: [
      { id: 'w1', color: '#f00', bendPoints: [{ x: 1, y: 2 }], fromBlockId: 'b1', fromPointId: 'p1', toJunctionX: 5, toJunctionY: 5 },
    ],
    busGroups: { bus1: { name: 'Main', rotation: 0 } },
  };
}

describe('parseDiagram', () => {
  it('accepts the bundled demo diagram', () => {
    const demo = JSON.parse(fs.readFileSync(DEMO_PATH, 'utf8'));
    expect(parseDiagram(demo).blocks.length).toBe(demo.blocks.length);
  });

  it('accepts the editor default blocks', () => {
    expect(() => parseDiagram({ blocks: DEFAULT_BLOCKS, wires: [], version: '1.0' })).not.toThrow();
  });

  it('accepts a well-formed diagram and keeps unknown keys', () => {
    const d = { ...validDiagram(), futureField: 1 };
    expect(parseDiagram(d)).toMatchObject({ futureField: 1, version: '1.0' });
  });

  it('defaults a missing version to 1.0', () => {
    const { version: _version, ...rest } = validDiagram();
    expect(parseDiagram(rest).version).toBe('1.0');
  });

  const bad: Array<[string, (d: ReturnType<typeof validDiagram>) => unknown, RegExp]> = [
    ['non-object', () => 'nope', /^diagram: expected an object/],
    ['missing blocks', (d) => ({ ...d, blocks: undefined }), /^blocks: expected an array/],
    ['wires not an array', (d) => ({ ...d, wires: {} }), /^wires: expected an array/],
    ['NaN coordinate', (d) => { d.blocks[0].x = NaN; return d; }, /blocks\[0\]\.x: expected a finite number/],
    ['string coordinate', (d) => { (d.blocks[0] as Record<string, unknown>).y = '10'; return d; }, /blocks\[0\]\.y/],
    ['bad block shape', (d) => { d.blocks[0].shape = 'hexagon'; return d; }, /blocks\[0\]\.shape: expected one of/],
    ['componentConfig array', (d) => { (d.blocks[0] as Record<string, unknown>).componentConfig = []; return d; }, /componentConfig: expected an object/],
    ['connection point missing id', (d) => { delete (d.blocks[0].connectionPoints[0] as Record<string, unknown>).id; return d; }, /connectionPoints\[0\]\.id/],
    ['bend point missing y', (d) => { d.wires[0].bendPoints = [{ x: 1 } as { x: number; y: number }]; return d; }, /bendPoints\[0\]\.y/],
    ['bad wireLayer', (d) => ({ ...d, wires: [{ ...d.wires[0], wireLayer: 'middle' }] }), /wireLayer/],
    ['bus group without name', (d) => ({ ...d, busGroups: { bus1: {} } }), /busGroups\.bus1\.name/],
    ['numeric version', (d) => ({ ...d, version: 2 }), /^version/],
    ['url() block color', (d) => { d.blocks[0].color = 'url(https://example.invalid/x)'; return d; }, /blocks\[0\]\.color: expected a CSS color/],
    ['var() wire color', (d) => ({ ...d, wires: [{ ...d.wires[0], color: 'var(--x)' }] }), /wires\[0\]\.color/],
    ['quoted point color', (d) => { d.blocks[0].connectionPoints[0].color = '#f00" x="'; return d; }, /connectionPoints\[0\]\.color/],
    ['unknown gauge', (d) => ({ ...d, wires: [{ ...d.wires[0], wireGauge: '__proto__' }] }), /wireGauge: expected an AWG gauge/],
    ['unknown segment gauge', (d) => ({ ...d, wires: [{ ...d.wires[0], segmentGauges: [{ segmentIndex: 0, gauge: '99 AWG' }] }] }), /segmentGauges\[0\]\.gauge/],
  ];

  it.each(bad)('rejects %s', (_name, mutate, message) => {
    expect(() => parseDiagram(mutate(validDiagram()))).toThrow(DiagramValidationError);
    expect(() => parseDiagram(mutate(validDiagram()))).toThrow(message);
  });
});

describe('parseDiagramJson', () => {
  it('rejects text that is not JSON', () => {
    expect(() => parseDiagramJson('{nope')).toThrow('not valid JSON');
  });

  it('parses and validates JSON text', () => {
    expect(parseDiagramJson(JSON.stringify(validDiagram())).blocks[0].id).toBe('b1');
  });
});

// Loosely typed on purpose: these tests build deliberately malformed diagrams.
type Loose = { blocks: Record<string, any>[]; wires: Record<string, any>[] }; // eslint-disable-line @typescript-eslint/no-explicit-any

describe('parseDiagram: pinout fields', () => {
  function pinoutDiagram() {
    const d = validDiagram() as unknown as Loose;
    d.blocks[0].pinout = { shape: 'rectangle', rows: 2, cols: 3, numberingMode: 'row-col' };
    Object.assign(d.blocks[0].connectionPoints[0], {
      pinNumber: 1, signalType: 'power', hidden: true, isBusPort: true, internalPinIds: ['a', 'b'],
    });
    d.wires[0].conductors = [
      { id: 'c1', fromInternalPinId: 'a', toInternalPinId: 'b', color: '#00ff00', gauge: '18 AWG', netName: 'CAN_H' },
    ];
    return d;
  }

  it('accepts a diagram using every pinout field', () => {
    expect(() => parseDiagram(pinoutDiagram())).not.toThrow();
  });

  it.each([
    ['conductor color', (d: Loose) => { d.wires[0].conductors[0].color = 'url(#x)'; }, /conductors\[0\]\.color/],
    ['conductor gauge', (d: Loose) => { d.wires[0].conductors[0].gauge = '99 AWG'; }, /conductors\[0\]\.gauge/],
    ['conductor pin id', (d: Loose) => { delete d.wires[0].conductors[0].toInternalPinId; }, /toInternalPinId/],
    ['conductors type', (d: Loose) => { d.wires[0].conductors = 'x'; }, /conductors/],
    ['pinout shape', (d: Loose) => { d.blocks[0].pinout.shape = 'hexagon'; }, /pinout\.shape/],
    ['pinout cols of zero', (d: Loose) => { d.blocks[0].pinout.cols = 0; }, /pinout\.cols/],
    ['numbering mode', (d: Loose) => { d.blocks[0].pinout.numberingMode = 'random'; }, /numberingMode/],
    ['signal type', (d: Loose) => { d.blocks[0].connectionPoints[0].signalType = 'laser'; }, /signalType/],
    ['internal pin ids', (d: Loose) => { d.blocks[0].connectionPoints[0].internalPinIds = [1]; }, /internalPinIds\[0\]/],
    ['pin number', (d: Loose) => { d.blocks[0].connectionPoints[0].pinNumber = '1'; }, /pinNumber/],
  ])('rejects a bad %s', (_name, mutate, message) => {
    const d = pinoutDiagram();
    mutate(d);
    expect(() => parseDiagram(d)).toThrow(message);
  });
});

import type { ConnectionPoint } from '../../core/types';
import { layoutPinout, layoutRectangle, applyNumberingMode, defaultPinoutLayout } from '../pinoutLayout';

const pins = (n: number, at?: { x: number; y: number }): ConnectionPoint[] =>
  Array.from({ length: n }, (_, i) => ({ id: `p${i}`, x: at?.x ?? i * 10, y: at?.y ?? 0, label: `P${i}`, color: '#fff', pinNumber: i + 1 }));
const finite = (r: { width: number; height: number; positions: { x: number; y: number }[] }) =>
  [r.width, r.height, ...r.positions.flatMap((p) => [p.x, p.y])].every(Number.isFinite);

describe('pinout layout', () => {
  it.each([
    ['no pins, rectangle', [], { shape: 'rectangle' as const }],
    ['no pins, circle', [], { shape: 'circle' as const }],
    ['zero columns', pins(4), { shape: 'rectangle' as const, rows: 0, cols: 0 }],
    ['fractional and NaN sizes', pins(5), { shape: 'rectangle' as const, rows: NaN, cols: 2.7 }],
  ])('gives finite geometry for %s', (_name, points, pinout) => {
    expect(finite(layoutPinout(points, pinout))).toBe(true);
  });

  it('never stacks pins that share coordinates', () => {
    const result = layoutPinout(pins(6, { x: 50, y: 50 }), { shape: 'auto' });
    expect(new Set(result.positions.map((p) => `${p.x},${p.y}`)).size).toBe(6);
  });

  it('uses whole columns', () => {
    const result = layoutRectangle(pins(4), 2, 2.9);
    expect(new Set(result.positions.map((p) => p.x)).size).toBe(2);
  });

  it('numbers a grid without dividing by zero', () => {
    const labels = [...applyNumberingMode(pins(3), { shape: 'rectangle', cols: 0, numberingMode: 'row-col' }).values()];
    expect(labels.every((l) => /^R\d+C\d+$/.test(l))).toBe(true);
    expect(applyNumberingMode([], { shape: 'rectangle', numberingMode: 'row-col' }).size).toBe(0);
  });

  it('default layout is a valid rectangle for any count', () => {
    for (const n of [0, 1, 12, 13, 40]) {
      const d = defaultPinoutLayout(n);
      expect(d.shape).toBe('rectangle');
      expect(d.rows! >= 1 && d.cols! >= 1 && d.rows! * d.cols! >= n).toBe(true);
    }
  });
});

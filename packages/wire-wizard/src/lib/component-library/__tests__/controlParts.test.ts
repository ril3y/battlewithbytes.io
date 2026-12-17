import { legend } from '../utils/controlParts';
import { generateComponent } from '../index';

describe('legend', () => {
  it('escapes its text', () => {
    expect(legend(0, 0, 'R&D <1>')).toContain('R&amp;D &lt;1&gt;');
  });

  it('squeezes only text that would overflow', () => {
    expect(legend(0, 0, 'RELAY', { size: 5.5, maxWidth: 25 })).not.toContain('textLength');
    expect(legend(0, 0, 'FUEL PUMP RELAY', { size: 5.5, maxWidth: 25 })).toContain('textLength="25"');
  });
});

// Saved diagrams attach wires to these points by id, so a redrawn component
// has to keep the ids. Positions are pinned too: moving one is allowed, but it
// changes saved diagrams and needs COMPONENT_GEOMETRY_VERSION bumped.
describe('redrawn controls keep their wire points', () => {
  const points = (id: string, config = {}) =>
    generateComponent(id, config).connectionPoints.map((p) => [p.id, p.x, p.y]);

  it.each([
    ['pushbutton', {}, [['term1', 20, 80], ['term2', 40, 80]]],
    ['toggle-switch', {}, [['top', 30, 5], ['bottom', 30, 75]]],
    ['spst-switch', {}, [['in', 0, 25], ['out', 80, 25]]],
    ['kill-switch', {}, [['nc1', 25, 100], ['nc2', 55, 100]]],
    ['relay', { type: '4-pin' }, [['term-30', 50, 100], ['term-87', 50, 0], ['term-85', 0, 50], ['term-86', 100, 50]]],
    ['relay', {}, [['term-30', 50, 100], ['term-87', 50, 0], ['term-85', 0, 50], ['term-86', 100, 50], ['term-87a', 35, 35]]],
  ])('%s %j', (id, config, expected) => {
    expect(points(id as string, config as object)).toEqual(expected);
  });

  it('does not reuse element ids between two drawings', () => {
    const ids = (svg: string) => [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    const a = ids(generateComponent('relay', {}).svg);
    const b = ids(generateComponent('relay', { bodyColor: '#274060' }).svg);
    expect(a.length).toBeGreaterThan(0);
    expect(a.filter((x) => b.includes(x))).toEqual([]);
  });
});

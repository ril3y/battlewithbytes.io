/**
 * Every wire point sits on the canvas grid.
 *
 * Blocks and wire corners snap to DEFAULT_GRID_SIZE. A wire point that is off
 * that grid can never line up with a corner, so the wire leaves it at a slant
 * instead of straight. This holds for every option a component offers and at
 * every scale.
 */
import { getAllComponents, generateComponent, COMPONENT_GEOMETRY_VERSION, FRAMEWORK_CONFIG_KEYS } from '../index';
import { DEFAULT_GRID_SIZE } from '../../core/constants';
import type { ComponentMetadata, ConfigField } from '../types';

const GRID = DEFAULT_GRID_SIZE;
const onGrid = (n: number) => Math.abs(n / GRID - Math.round(n / GRID)) < 1e-6;

/** What the picker places: every option at its declared default. */
function defaults(metadata: ComponentMetadata): Record<string, unknown> {
  const config: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(metadata.config ?? {}) as [string, ConfigField][]) {
    if ((FRAMEWORK_CONFIG_KEYS as readonly string[]).includes(key)) continue;
    config[key] = field.default;
  }
  return config;
}

/**
 * No options at all, the picker's defaults, then each option changed on its
 * own. Numbers are tried off their step too, because a diagram file can hold
 * any value.
 */
function variants(metadata: ComponentMetadata): Record<string, unknown>[] {
  const base = defaults(metadata);
  const out: Record<string, unknown>[] = [{}, base];
  for (const [key, field] of Object.entries(metadata.config ?? {}) as [string, ConfigField][]) {
    if ((FRAMEWORK_CONFIG_KEYS as readonly string[]).includes(key)) continue;
    if (field.type === 'select') {
      for (const option of field.options ?? []) out.push({ ...base, [key]: option.value });
    } else if (field.type === 'boolean') {
      out.push({ ...base, [key]: !field.default });
    } else if (field.type === 'number') {
      const start = typeof field.default === 'number' ? field.default : 0;
      for (const value of [field.min, field.max, start + 1, start + (field.step ?? 1), start + 3, start + 5]) {
        if (typeof value === 'number') out.push({ ...base, [key]: value });
      }
    }
  }
  return out;
}

const components = getAllComponents().filter((c) => c.metadata.id !== 'custom-svg');

// A saved block keeps its own copy of these numbers. If this snapshot changes,
// the layout of a component changed: bump COMPONENT_GEOMETRY_VERSION and list
// the component under the new version in GEOMETRY_CHANGES (lib/component-
// library/index.ts), or blocks already in people's diagrams will keep their
// old points under the new drawing.
test('layout of every component as placed from the picker', () => {
  const layout = Object.fromEntries(components.map((c) => {
    const { dimensions, connectionPoints } = generateComponent(c.metadata.id, defaults(c.metadata));
    return [
      c.metadata.id,
      `${dimensions.width}x${dimensions.height} ` + connectionPoints.map((p) => `${p.id}@${p.x},${p.y}`).join(' '),
    ];
  }));
  expect({ version: COMPONENT_GEOMETRY_VERSION, layout }).toMatchSnapshot();
});
const SCALES = [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1];

describe.each(components.map((c) => [c.metadata.id, c] as const))('%s', (id, component) => {
  // A block turns about its centre. Unless width + height is a whole number
  // of double cells, a quarter turn leaves every point half a cell off.
  it('stays on the grid when turned a quarter', () => {
    for (const config of variants(component.metadata)) {
      const { width, height } = generateComponent(id, config).dimensions;
      expect({ config, width, height, turns: (width + height) % (2 * GRID) === 0 }).toEqual({ config, width, height, turns: true });
    }
  });

  it('draws at a size that is a whole number of grid cells', () => {
    for (const config of variants(component.metadata)) {
      const { width, height } = generateComponent(id, config).dimensions;
      expect({ config, width: onGrid(width), height: onGrid(height) }).toEqual({ config, width: true, height: true });
    }
  });

  it('puts every wire point on the grid, inside the drawing', () => {
    for (const config of variants(component.metadata)) {
      const { connectionPoints, dimensions } = generateComponent(id, config);
      const bad = connectionPoints
        .filter((p) => !onGrid(p.x) || !onGrid(p.y) || p.x < 0 || p.y < 0 || p.x > dimensions.width || p.y > dimensions.height)
        .map((p) => `${p.id} (${p.x}, ${p.y})`);
      expect({ config, bad }).toEqual({ config, bad: [] });
    }
  });

  it('keeps wire points on the grid at every scale', () => {
    const base = defaults(component.metadata);
    const native = generateComponent(id, base);
    const spots = (points: Array<{ x: number; y: number }>) => new Set(points.map((p) => `${p.x},${p.y}`)).size;
    for (const scale of SCALES) {
      const { connectionPoints, dimensions } = generateComponent(id, { ...base, scale });
      const { width, height } = dimensions;
      expect({ scale, width, height, fits: onGrid(width) && onGrid(height) && (width + height) % (2 * GRID) === 0 })
        .toEqual({ scale, width, height, fits: true });
      // No two separate points are ever merged into one.
      expect({ scale, spots: spots(connectionPoints) }).toEqual({ scale, spots: spots(native.connectionPoints) });

      // Where the drawing shows each point at this size: it keeps its
      // proportions, centred in the rounded box.
      const fit = Math.min(width / native.dimensions.width, height / native.dimensions.height);
      const drawn = native.connectionPoints.map((p) => ({
        x: (width - native.dimensions.width * fit) / 2 + p.x * fit,
        y: (height - native.dimensions.height * fit) / 2 + p.y * fit,
      }));
      const snapped = drawn.map((p) => ({ x: Math.round(p.x / GRID) * GRID, y: Math.round(p.y / GRID) * GRID }));
      if (spots(snapped) < spots(native.connectionPoints)) {
        // Too small for the grid: snapping would merge two points, so they
        // stay exactly where the drawing has them.
        connectionPoints.forEach((p, i) => {
          expect(p.x).toBeCloseTo(drawn[i].x, 6);
          expect(p.y).toBeCloseTo(drawn[i].y, 6);
        });
        continue;
      }

      const bad = connectionPoints.filter((p) => !onGrid(p.x) || !onGrid(p.y)).map((p) => `${p.id} (${p.x}, ${p.y})`);
      expect({ scale, bad }).toEqual({ scale, bad: [] });
    }
  });

  it('leaves room between separate wire points', () => {
    for (const config of variants(component.metadata)) {
      const points = generateComponent(id, config).connectionPoints.filter((p) => !p.hidden);
      const crowded: string[] = [];
      for (let i = 0; i < points.length; i++) {
        for (let j = i + 1; j < points.length; j++) {
          const distance = Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y);
          // Hidden pins, which sit behind their port, are already left out:
          // two points that can be seen must never share a spot either.
          if (distance < 2 * GRID) crowded.push(`${points[i].id}/${points[j].id} ${distance}`);
        }
      }
      expect({ config, crowded }).toEqual({ config, crowded: [] });
    }
  });
});

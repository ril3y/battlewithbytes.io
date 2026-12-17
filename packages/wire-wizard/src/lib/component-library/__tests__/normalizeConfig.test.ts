import * as fs from 'fs';
import * as path from 'path';
import { normalizeConfig, isSafeColor } from '../normalizeConfig';
import { getAllComponents, getComponent, generateComponent, getComponentDimensions, COMPONENT_REGISTRY } from '../index';
import type { ConfigField } from '../types';

const schema: Record<string, ConfigField> = {
  count: { type: 'number', label: 'Count', default: 4, min: 2, max: 12, step: 1 },
  spacing: { type: 'number', label: 'Spacing', default: 2.5, min: 1, max: 10, step: 0.5 },
  mode: { type: 'select', label: 'Mode', default: 'a', options: [{ value: 'a', label: 'A' }, { value: 2, label: 'Two' }] },
  on: { type: 'boolean', label: 'On', default: true },
  tint: { type: 'color', label: 'Tint', default: '#123456' },
  name: { type: 'string', label: 'Name', default: '' },
  list: { type: 'array', label: 'List', default: [1], items: { type: 'number', label: 'n', default: 1, min: 1, max: 5 } },
};

describe('normalizeConfig', () => {
  it('clamps and rounds counts', () => {
    expect(normalizeConfig(schema, { count: 1e9 }).count).toBe(12);
    expect(normalizeConfig(schema, { count: -5 }).count).toBe(2);
    expect(normalizeConfig(schema, { count: 3.7 }).count).toBe(4);
    expect(normalizeConfig(schema, { count: '7' }).count).toBe(7);
    expect(normalizeConfig(schema, { count: NaN }).count).toBe(4);
    expect(normalizeConfig(schema, { count: Infinity }).count).toBe(4);
    expect(normalizeConfig(schema, { count: {} }).count).toBe(4);
  });

  it('keeps fractional steps fractional', () => {
    expect(normalizeConfig(schema, { spacing: 3.25 }).spacing).toBe(3.25);
  });

  it('restricts selects to their options, keeping the option type', () => {
    expect(normalizeConfig(schema, { mode: '2' }).mode).toBe(2);
    expect(normalizeConfig(schema, { mode: 'evil' }).mode).toBe('a');
  });

  it('coerces booleans, colors and strings', () => {
    expect(normalizeConfig(schema, { on: 'false' }).on).toBe(false);
    expect(normalizeConfig(schema, { on: 1 }).on).toBe(true);
    expect(normalizeConfig(schema, { tint: '#abc' }).tint).toBe('#abc');
    expect(normalizeConfig(schema, { tint: '#222"><x' }).tint).toBe('#123456');
    expect(normalizeConfig(schema, { name: 'x'.repeat(1000) }).name).toHaveLength(200);
    expect(normalizeConfig(schema, { name: 42 }).name).toBe('');
  });

  it('caps arrays and normalizes their items', () => {
    const list = normalizeConfig(schema, { list: Array(1000).fill(99) }).list as number[];
    expect(list).toHaveLength(64);
    expect(list.every((n) => n === 5)).toBe(true);
  });

  it('leaves missing fields missing and passes unknown keys through', () => {
    expect(normalizeConfig(schema, { extra: 'kept' })).toEqual({ extra: 'kept' });
  });
});

describe('isSafeColor', () => {
  it.each(['#fff', '#ffff', '#f1c40f', '#f1c40f88', 'rgb(1, 2, 3)', 'rgba(1,2,3,0.5)', 'hsl(10, 20%, 30%)', 'red', 'transparent'])(
    'accepts %s', (c) => expect(isSafeColor(c)).toBe(true),
  );
  it.each(['#12', 'url(#x)', 'red;fill:blue', '"><x', 'rgb(var(--x))', '', 42])(
    'rejects %p', (c) => expect(isSafeColor(c)).toBe(false),
  );
});

describe('generators with hostile counts', () => {
  it.each(getAllComponents().map((c) => [c.metadata.id] as const))('%s stays bounded', (id) => {
    const def = getComponent(id)!;
    const config: Record<string, unknown> = {};
    for (const [key, field] of Object.entries(def.metadata.config)) {
      if (field.type === 'number') config[key] = 1e9;
      if (field.type === 'array') config[key] = Array(100_000).fill(1e9);
    }
    const started = Date.now();
    const result = generateComponent(id, config);
    // Generous: an unbounded count would run for minutes; this only has to
    // survive a loaded CI machine running other suites in parallel.
    expect(Date.now() - started).toBeLessThan(5000);
    expect(result.connectionPoints.length).toBeLessThan(200);
  });
});

describe('real diagrams are not altered', () => {
  it('leaves every demo-diagram component config unchanged', () => {
    const demoPath = path.resolve(__dirname, '../../../../../../apps/web/src/app/tools/wire-wizard/demo-diagram.json');
    const demo = JSON.parse(fs.readFileSync(demoPath, 'utf8'));
    let checked = 0;
    for (const block of demo.blocks) {
      const def = COMPONENT_REGISTRY[block.componentType];
      if (!def || !block.componentConfig) continue;
      expect(normalizeConfig(def.metadata.config, block.componentConfig)).toEqual(block.componentConfig);
      checked++;
    }
    expect(checked).toBeGreaterThan(10);
  });
});

describe('non-finite geometry from keys outside the schema', () => {
  it.each(['bad', '-Infinity', NaN, Infinity, -Infinity, 1e308, null, false, []])('terminal-block spacing %p is refused, not drawn as NaN', (spacing) => {
    expect(() => generateComponent('terminal-block', { spacing })).toThrow(/invalid dimensions|connection point/);
    expect(() => getComponentDimensions('terminal-block', { spacing })).toThrow(/invalid dimensions/);
  });

  it('accepts an ordinary spacing', () => {
    expect(Number.isFinite(generateComponent('terminal-block', { spacing: 20 }).dimensions.width)).toBe(true);
  });
});

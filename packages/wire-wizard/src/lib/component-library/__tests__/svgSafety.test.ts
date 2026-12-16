/**
 * Generator output is inserted into the page with dangerouslySetInnerHTML, and
 * component config comes from diagram JSON (localStorage, imported files, the
 * embed route's ?d= / ?src=). These tests prove that no config value can turn
 * into markup that runs script.
 */

import { getAllComponents, generateComponent } from '../index';
import type { ComponentDefinition } from '../types';

const SVG_NS = 'http://www.w3.org/2000/svg';

const PAYLOADS = [
  '"/><img src=x onerror="window.__pwned=1">',
  "'/><image href=x onerror='window.__pwned=1'/>",
  '</text><foreignObject><div onmouseover="window.__pwned=1">x</div></foreignObject>',
  '" onload="window.__pwned=1" x="',
  '</svg><img src=x onerror=window.__pwned=1>',
];

function defaultConfig(def: ComponentDefinition): Record<string, unknown> {
  const config: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(def.metadata.config ?? {})) {
    config[key] = field.default;
  }
  return config;
}

/** Every config key whose default is a string, plus common free-text keys. */
function stringKeys(def: ComponentDefinition): string[] {
  const keys = new Set<string>(['label', 'name', 'color', 'modelLabel']);
  for (const [key, field] of Object.entries(def.metadata.config ?? {})) {
    if (typeof field.default === 'string') keys.add(key);
  }
  return [...keys];
}

/** Mount the SVG the way BlockShape does: as innerHTML of an <svg>. */
function mount(svg: string): Element {
  const host = document.createElementNS(SVG_NS, 'svg');
  host.innerHTML = svg;
  document.body.appendChild(host);
  return host;
}

function unsafeNodes(root: Element): string[] {
  const problems: string[] = [];
  root.querySelectorAll('*').forEach((el) => {
    if (el.namespaceURI !== SVG_NS) problems.push(`non-SVG element <${el.localName}>`);
    if (['script', 'foreignObject', 'iframe'].includes(el.localName)) {
      problems.push(`<${el.localName}>`);
    }
    for (const attr of Array.from(el.attributes)) {
      if (/^on/i.test(attr.name)) problems.push(`${el.localName}[${attr.name}]`);
      if (/href$/i.test(attr.name) && !attr.value.startsWith('#')) {
        problems.push(`${el.localName}[${attr.name}=${attr.value}]`);
      }
    }
  });
  return problems;
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('component SVG output', () => {
  const components = getAllComponents();

  it.each(components.map((c) => [c.metadata.id, c] as const))(
    '%s: injected config values cannot add script to the page',
    (_id, def) => {
      for (const payload of PAYLOADS) {
        const config = defaultConfig(def);
        for (const key of stringKeys(def)) config[key] = payload;

        let svg: string;
        try {
          svg = generateComponent(def.metadata.id, config).svg;
        } catch {
          // Refusing to render hostile input is an acceptable outcome.
          continue;
        }
        const root = mount(svg);
        expect(unsafeNodes(root)).toEqual([]);
      }
    },
  );

  it.each(components.map((c) => [c.metadata.id, c] as const))(
    '%s: default config renders without losing elements',
    (_id, def) => {
      const svg = generateComponent(def.metadata.id, defaultConfig(def)).svg;
      const root = mount(svg);
      expect(root.querySelectorAll('*').length).toBeGreaterThan(1);
      expect(unsafeNodes(root)).toEqual([]);
    },
  );
});

describe('free-text config fields', () => {
  const TEXT = `R&D <12V> "main" 'aux'`;
  const withStringFields = getAllComponents().filter((c) =>
    Object.values(c.metadata.config ?? {}).some((f) => f.type === 'string'),
  );

  it('covers every component with a string field', () => {
    expect(withStringFields.length).toBeGreaterThan(0);
  });

  it.each(withStringFields.map((c) => [c.metadata.id, c] as const))(
    '%s renders markup characters in text literally',
    (_id, def) => {
      const config = defaultConfig(def);
      for (const [key, field] of Object.entries(def.metadata.config ?? {})) {
        if (field.type === 'string') config[key] = TEXT;
        // Labels are optional on some components; make sure they are drawn.
        if (field.type === 'boolean' && /^showLabel/.test(key)) config[key] = true;
      }
      const root = mount(generateComponent(def.metadata.id, config).svg);
      expect(root.textContent).toContain(TEXT);
    },
  );
});

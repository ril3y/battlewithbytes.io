/**
 * The sanitizer must not change what the built-in components draw: for every
 * component at its default config, the sanitized SVG has the same elements and
 * attributes as the raw generator output.
 */

jest.mock('../utils/sanitizeSvg', () => ({
  ...jest.requireActual('../utils/sanitizeSvg'),
  // Let the registry hand back raw generator output in this file only.
  sanitizeSvg: (svg: string) => svg,
}));

import { getAllComponents, generateComponent } from '../index';

const { sanitizeSvg } = jest.requireActual('../utils/sanitizeSvg') as typeof import('../utils/sanitizeSvg');

function signature(svg: string): string[] {
  const host = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  host.innerHTML = svg;
  return Array.from(host.querySelectorAll('*')).map((el) => {
    const attrs = Array.from(el.attributes)
      .filter((a) => !a.name.startsWith('xmlns'))
      // XML parsing normalizes newlines in attribute values to spaces, which
      // path data and every other SVG attribute treat identically.
      .map((a) => `${a.name}=${a.value.replace(/\s+/g, ' ')}`)
      .sort();
    return `${el.localName}[${attrs.join(' ')}]`;
  });
}

describe('sanitizer is lossless for built-in components', () => {
  it.each(getAllComponents().map((c) => [c.metadata.id, c] as const))('%s', (id, def) => {
    const config: Record<string, unknown> = {};
    for (const [key, field] of Object.entries(def.metadata.config ?? {})) config[key] = field.default;
    const raw = generateComponent(id, config).svg;
    expect(signature(sanitizeSvg(raw))).toEqual(signature(raw));
  });
});

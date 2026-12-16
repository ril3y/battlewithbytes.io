import { sanitizeSvg, UnsafeSvgError } from '../utils/sanitizeSvg';

function parse(svg: string): Element {
  const host = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  host.innerHTML = svg;
  return host;
}

describe('sanitizeSvg', () => {
  it('keeps drawing elements, gradients, filters and same-document references', () => {
    const input = `
      <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 10 10" width="10" height="10">
        <defs>
          <linearGradient id="g"><stop offset="0" stop-color="#fff"/></linearGradient>
          <filter id="f"><feGaussianBlur stdDeviation="1"/><feMerge><feMergeNode in="SourceGraphic"/></feMerge></filter>
          <symbol id="s"><circle r="1"/></symbol>
        </defs>
        <rect fill="url(#g)" filter="url(#f)" width="10" height="10"/>
        <use href="#s"/><use xlink:href="#s"/>
        <text font-family="Arial" x="1" y="1">12V &amp; GND</text>
      </svg>`;
    const out = parse(sanitizeSvg(input));
    expect(out.querySelectorAll('*').length).toBe(parse(input).querySelectorAll('*').length);
    expect(out.querySelector('rect')!.getAttribute('fill')).toBe('url(#g)');
    expect(out.querySelectorAll('use')[1].getAttributeNS('http://www.w3.org/1999/xlink', 'href')).toBe('#s');
    expect(out.querySelector('text')!.textContent).toBe('12V & GND');
  });

  it('adds the SVG namespace to markup that omits xmlns', () => {
    const out = parse(sanitizeSvg('<svg viewBox="0 0 1 1"><rect width="1" height="1"/></svg>'));
    expect(out.querySelector('rect')!.namespaceURI).toBe('http://www.w3.org/2000/svg');
  });

  it('removes script, foreignObject, style, image and animation elements', () => {
    const out = sanitizeSvg(`<svg>
      <script>window.__pwned=1</script>
      <foreignObject><div xmlns="http://www.w3.org/1999/xhtml">x</div></foreignObject>
      <style>body{display:none}</style>
      <image href="https://example.invalid/x.png"/>
      <a href="javascript:alert(1)"><rect/></a>
      <set attributeName="href" to="javascript:alert(1)"/>
      <circle r="1"/>
    </svg>`);
    expect(out).not.toMatch(/script|foreignObject|style|image|<a |<set|javascript/i);
    expect(out).toContain('<circle');
  });

  it('removes event handlers, external hrefs and external url() references', () => {
    const out = parse(sanitizeSvg(`<svg onload="x()">
      <rect onclick="x()" ONMOUSEOVER="x()" fill="url(https://example.invalid/a#b)" width="1"/>
      <use href="https://example.invalid/sprite.svg#a"/>
      <use xlink:href="data:image/svg+xml,&lt;svg/&gt;" xmlns:xlink="http://www.w3.org/1999/xlink"/>
    </svg>`));
    for (const el of Array.from(out.querySelectorAll('*'))) {
      for (const attr of Array.from(el.attributes)) {
        expect(attr.name).not.toMatch(/^on/i);
        expect(attr.name).not.toMatch(/href/);
        expect(attr.value).not.toMatch(/example\.invalid/);
      }
    }
    expect(out.querySelector('rect')!.getAttribute('width')).toBe('1');
  });

  it('drops comments and processing instructions', () => {
    const out = sanitizeSvg('<?xml version="1.0"?><svg><!-- hi --><?pi data?><rect/></svg>');
    expect(out).not.toMatch(/<!--|<\?/);
  });

  it('rejects markup that is not well-formed (attribute or tag break-outs)', () => {
    expect(() => sanitizeSvg('<svg><text fill=""/><img src=x onerror=alert(1)>"/></svg>')).toThrow(UnsafeSvgError);
    expect(() => sanitizeSvg('<svg></svg><img src=x onerror=alert(1)>')).toThrow(UnsafeSvgError);
  });

  it('rejects DOCTYPE and entity declarations', () => {
    expect(() => sanitizeSvg('<!DOCTYPE svg [<!ENTITY a "b">]><svg>&a;</svg>')).toThrow(UnsafeSvgError);
  });

  it('drops attributes that spell a resource function with escapes, comments or other CSS functions', () => {
    const out = parse(sanitizeSvg(`<svg>
      <rect id="a" fill="\\75 rl(https://example.invalid/x)"/>
      <rect id="b" fill="u/**/rl(https://example.invalid/x)"/>
      <rect id="c" fill="image-set('https://example.invalid/x' 1x)"/>
      <rect id="d" fill="url('#grad')" stroke="url(&quot;https://example.invalid/x&quot;)"/>
    </svg>`));
    expect(out.querySelector('#a')!.hasAttribute('fill')).toBe(false);
    expect(out.querySelector('#b')!.hasAttribute('fill')).toBe(false);
    expect(out.querySelector('#c')!.hasAttribute('fill')).toBe(false);
    expect(out.querySelector('#d')!.getAttribute('fill')).toBe("url('#grad')");
    expect(out.querySelector('#d')!.hasAttribute('stroke')).toBe(false);
  });

  it('keeps only paint declarations with plain values in style', () => {
    const out = parse(sanitizeSvg(`<svg>
      <stop id="s1" style="stop-color:#222;stop-opacity:1"/>
      <stop id="s2" style="stop-color:#222;background:url(https://example.invalid/x);behavior:x"/>
      <rect id="r" style="fill:var(--x);display:none"/>
    </svg>`));
    expect(out.querySelector('#s1')!.getAttribute('style')).toBe('stop-color:#222;stop-opacity:1');
    expect(out.querySelector('#s2')!.getAttribute('style')).toBe('stop-color:#222');
    expect(out.querySelector('#r')!.hasAttribute('style')).toBe(false);
  });
});


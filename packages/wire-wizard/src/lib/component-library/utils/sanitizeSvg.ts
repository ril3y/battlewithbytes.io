/**
 * SVG sanitizer for generator output.
 *
 * Component SVG is built by string templates that interpolate component config,
 * and that config comes from diagram JSON the user (or a link) supplies. The
 * result is inserted with dangerouslySetInnerHTML, so anything that slips
 * through here runs as script on the site's origin.
 *
 * Approach: parse as XML (so malformed or broken-out markup fails instead of
 * being "repaired" by the HTML parser), keep only an allowlist of SVG drawing
 * elements, drop event-handler attributes and any reference to a resource
 * outside the document, then serialize the cleaned tree.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
const XLINK_NS = 'http://www.w3.org/1999/xlink';

/** Elements that draw or define paint. No script, style, foreignObject, image,
 * feImage, animation (animate/set can rewrite href), or anchors. */
const ALLOWED_ELEMENTS = new Set([
  'svg', 'g', 'defs', 'symbol', 'use', 'title', 'desc',
  'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon',
  'text', 'tspan', 'textPath',
  'linearGradient', 'radialGradient', 'stop', 'pattern', 'clipPath', 'mask', 'marker',
  'filter', 'feBlend', 'feColorMatrix', 'feComponentTransfer', 'feComposite',
  'feConvolveMatrix', 'feDiffuseLighting', 'feDisplacementMap', 'feDistantLight',
  'feDropShadow', 'feFlood', 'feFuncA', 'feFuncB', 'feFuncG', 'feFuncR',
  'feGaussianBlur', 'feMerge', 'feMergeNode', 'feMorphology', 'feOffset',
  'fePointLight', 'feSpecularLighting', 'feSpotLight', 'feTile', 'feTurbulence',
]);

/** Same-document paint/filter references: url(#id), optionally quoted. */
const LOCAL_URL = /url\(\s*(['"]?)#[\w.:-]+\1\s*\)/gi;
/** CSS functions that can load a resource. Checked after removing LOCAL_URL. */
const RESOURCE_FN = /\b(url|image|image-set|-webkit-image-set|cross-fade|element|src)\s*\(/i;

/** Properties generators put in `style` (gradient stops), plus plain paint. */
const STYLE_PROPERTIES = new Set([
  'stop-color', 'stop-opacity', 'fill', 'fill-opacity', 'stroke', 'stroke-opacity', 'stroke-width', 'opacity',
]);
/** A color or a plain number/percentage: nothing that can reference anything. */
const STYLE_VALUE = /^(#[0-9a-f]{3,8}|(rgb|rgba|hsl|hsla)\([\d\s.,%+-]+\)|[a-z]{3,20}|[\d.]+%?)$/i;

export class UnsafeSvgError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnsafeSvgError';
  }
}

function isAllowedAttribute(attr: Attr): boolean {
  const name = attr.localName.toLowerCase();
  if (name.startsWith('on')) return false;

  // Only plain, xml:, xmlns and xlink:href attributes are SVG presentation data.
  const ns = attr.namespaceURI;
  const isXlink = ns === XLINK_NS;
  if (ns && !isXlink && ns !== 'http://www.w3.org/XML/1998/namespace' && ns !== 'http://www.w3.org/2000/xmlns/') {
    return false;
  }

  if (name === 'href') return /^#[\w.:-]+$/.test(attr.value.trim());
  if (isXlink) return false;

  // CSS escapes (\75 rl) and comments (u/**/rl) can spell a resource function
  // that a pattern match would miss; no legitimate SVG attribute needs them.
  if (attr.value.includes('\\') || attr.value.includes('/*')) return false;
  if (RESOURCE_FN.test(attr.value.replace(LOCAL_URL, ''))) return false;
  return true;
}

/** Keep only allowlisted declarations with plain values; null if none remain. */
function cleanStyle(style: string): string | null {
  const kept: string[] = [];
  for (const declaration of style.split(';')) {
    const colon = declaration.indexOf(':');
    if (colon < 0) continue;
    const property = declaration.slice(0, colon).trim().toLowerCase();
    const value = declaration.slice(colon + 1).trim();
    if (STYLE_PROPERTIES.has(property) && STYLE_VALUE.test(value)) kept.push(`${property}:${value}`);
  }
  return kept.length > 0 ? kept.join(';') : null;
}

function clean(node: Node): void {
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === 1 /* ELEMENT_NODE */) {
      const el = child as Element;
      if (el.namespaceURI !== SVG_NS || !ALLOWED_ELEMENTS.has(el.localName)) {
        node.removeChild(el);
        continue;
      }
      for (const attr of Array.from(el.attributes)) {
        if (attr.localName.toLowerCase() === 'style' && !attr.namespaceURI) {
          // Own allowlist: declarations whose values cannot reference anything.
          const style = cleanStyle(attr.value);
          if (style === null) el.removeAttributeNode(attr);
          else attr.value = style;
        } else if (!isAllowedAttribute(attr)) {
          el.removeAttributeNode(attr);
        }
      }
      clean(el);
    } else if (child.nodeType !== 3 /* TEXT_NODE */) {
      // Comments, CDATA and processing instructions carry nothing we draw.
      node.removeChild(child);
    }
  }
}

/**
 * Return a safe copy of `markup`: one or more SVG elements (with or without an
 * outer `<svg>` and with or without an xmlns declaration).
 *
 * Throws UnsafeSvgError when the markup is not well-formed XML, which is what
 * attribute or tag break-outs from interpolated config produce. Callers already
 * treat a throwing generator as "could not render this component".
 */
export function sanitizeSvg(markup: string): string {
  if (typeof DOMParser === 'undefined' || typeof XMLSerializer === 'undefined') {
    throw new UnsafeSvgError('SVG sanitizing needs a DOM (DOMParser/XMLSerializer)');
  }
  if (/<!DOCTYPE|<!ENTITY/i.test(markup)) {
    throw new UnsafeSvgError('SVG must not contain a DOCTYPE or entity declarations');
  }

  const body = markup.replace(/^\s*<\?xml[^>]*\?>/i, '');
  // Wrapping gives fragments (and generators that omit xmlns) the SVG
  // namespace by inheritance; the wrapper itself is not emitted.
  const wrapped = `<svg xmlns="${SVG_NS}" xmlns:xlink="${XLINK_NS}">${body}</svg>`;
  const doc = new DOMParser().parseFromString(wrapped, 'image/svg+xml');
  if (doc.getElementsByTagName('parsererror').length > 0) {
    throw new UnsafeSvgError('Component produced SVG that is not well-formed');
  }

  const root = doc.documentElement;
  clean(root);

  const serializer = new XMLSerializer();
  return Array.from(root.childNodes)
    .map((n) => serializer.serializeToString(n))
    .join('');
}

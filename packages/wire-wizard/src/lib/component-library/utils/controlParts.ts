/**
 * Shared drawing parts for switches, buttons and relays, so they read as one
 * family: the same housing, the same steel and brass, the same screw
 * terminals and the same label type. Every id takes a per-drawing suffix,
 * because many drawings share one document on the canvas.
 */
import { darkenColor, lightenColor } from './colorUtils';
import { escapeXml } from './svgUtils';

/** Label colours that hold up on the dark canvas. */
export const INK = '#dbe2df';
export const INK_DIM = '#8d9894';
export const ON_GREEN = '#5ee6a8';
export const LABEL_FONT = 'Arial, Helvetica, sans-serif';

export function partId(): string {
  return Math.random().toString(36).substring(2, 9);
}

/**
 * Gradients and the soft shadow used by the parts below.
 * `accent` colours the cap of a button or the tip of a lever.
 */
export function controlDefs(id: string, accent: string = '#d32f2f'): string {
  return `
    <linearGradient id="housing-${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#3b4246"/>
      <stop offset="100%" stop-color="#1c2022"/>
    </linearGradient>
    <linearGradient id="steel-${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f5f7f8"/>
      <stop offset="35%" stop-color="#aeb5b9"/>
      <stop offset="65%" stop-color="#71797d"/>
      <stop offset="100%" stop-color="#cdd3d6"/>
    </linearGradient>
    <linearGradient id="brass-${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f3dca6"/>
      <stop offset="55%" stop-color="#cba55d"/>
      <stop offset="100%" stop-color="#8d692c"/>
    </linearGradient>
    <radialGradient id="cap-${id}" cx="0.36" cy="0.3" r="0.8">
      <stop offset="0%" stop-color="${lightenColor(accent, 35)}"/>
      <stop offset="45%" stop-color="${accent}"/>
      <stop offset="100%" stop-color="${darkenColor(accent, 40)}"/>
    </radialGradient>
    <radialGradient id="gloss-${id}" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.6"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
    <filter id="shadow-${id}" x="-30%" y="-30%" width="160%" height="170%">
      <feDropShadow dx="0" dy="1.5" stdDeviation="1.4" flood-color="#000000" flood-opacity="0.5"/>
    </filter>`;
}

/** The dark moulded body every control sits in. */
export function housing(id: string, x: number, y: number, w: number, h: number, rx: number = 5): string {
  return `
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"
          fill="url(#housing-${id})" stroke="#0b0d0e" stroke-width="1" filter="url(#shadow-${id})"/>
    <rect x="${x + 1.5}" y="${y + 1.5}" width="${w - 3}" height="${h - 3}" rx="${Math.max(rx - 1.5, 0)}"
          fill="none" stroke="#ffffff" stroke-opacity="0.08" stroke-width="0.8"/>`;
}

/** A slotted screw head, seen from above. */
export function slottedScrew(id: string, cx: number, cy: number, r: number, slotAngle: number = -30): string {
  return `
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#steel-${id})" stroke="#3d4447" stroke-width="0.6"/>
    <line x1="${cx - r * 0.72}" y1="${cy}" x2="${cx + r * 0.72}" y2="${cy}"
          stroke="#2a2f31" stroke-width="${Math.max(r * 0.28, 0.7)}" stroke-linecap="round"
          transform="rotate(${slotAngle}, ${cx}, ${cy})"/>`;
}

/** A brass screw terminal block, centred on x with its top at y. */
export function screwTerminal(id: string, x: number, y: number, w: number = 12, h: number = 16): string {
  return `
    <rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" rx="1.5"
          fill="url(#brass-${id})" stroke="#6d5122" stroke-width="0.6"/>
    ${slottedScrew(id, x, y + h * 0.4, Math.min(w, h) * 0.3)}`;
}

/** A short upper-case legend. `maxWidth` squeezes text that would overflow. */
export function legend(
  x: number,
  y: number,
  text: string,
  options: { size?: number; fill?: string; anchor?: 'start' | 'middle' | 'end'; maxWidth?: number } = {},
): string {
  const { size = 6, fill = INK, anchor = 'middle', maxWidth } = options;
  const value = String(text);
  // Arial bold capitals run about 0.68em wide.
  const squeeze = maxWidth !== undefined && value.length * size * 0.68 > maxWidth
    ? ` textLength="${maxWidth}" lengthAdjust="spacingAndGlyphs"`
    : '';
  return `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${LABEL_FONT}" font-size="${size}" font-weight="bold" fill="${fill}"${squeeze}>${escapeXml(value)}</text>`;
}

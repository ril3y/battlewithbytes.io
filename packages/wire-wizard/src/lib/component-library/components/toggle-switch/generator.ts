/**
 * Toggle Switch SVG Generator
 *
 * Draws a panel toggle switch from the front: a bat handle in a hex nut, with
 * ON and OFF legends and a solder tab top and bottom.
 */

import type { GeneratorResult, ConnectionPointDefinition } from '../../types';
import { wrapSvg } from '../../utils/svgUtils';
import { darkenColor, lightenColor } from '../../utils/colorUtils';
import { controlDefs, housing, legend, partId, INK, INK_DIM, ON_GREEN } from '../../utils/controlParts';

export interface ToggleSwitchConfig {
  bodyColor?: string;
  leverColor?: string;
  terminalColor?: string;
  isOn?: boolean;
}

const DEFAULT_CONFIG: Required<ToggleSwitchConfig> = {
  bodyColor: '#2a2a2a',
  leverColor: '#d32f2f',
  terminalColor: '#d4a574',
  isOn: false,
};

const WIDTH = 60;
const HEIGHT = 80;

export function getDimensions(): { width: number; height: number } {
  return { width: WIDTH, height: HEIGHT };
}

export function generate(config: ToggleSwitchConfig = {}): GeneratorResult {
  const c = { ...DEFAULT_CONFIG, ...config };
  const id = partId();

  const cx = WIDTH / 2;
  const cy = 40;
  // The bat handle leans toward the legend that is active.
  const tipY = c.isOn ? cy - 7.5 : cy + 7.5;
  const hex = [0, 60, 120, 180, 240, 300]
    .map((a) => `${(cx + 9.5 * Math.cos((a * Math.PI) / 180)).toFixed(2)},${(cy + 9.5 * Math.sin((a * Math.PI) / 180)).toFixed(2)}`)
    .join(' ');

  const content = `
      <!-- Solder tabs -->
      <rect x="26" y="1" width="8" height="17" rx="1.5" fill="url(#tab-${id})" stroke="#6d5122" stroke-width="0.6"/>
      <rect x="26" y="62" width="8" height="17" rx="1.5" fill="url(#tab-${id})" stroke="#6d5122" stroke-width="0.6"/>

      ${housing(id, 11, 15, 38, 50, 5)}
      <rect x="14.5" y="18.5" width="31" height="43" rx="3" fill="#0f1213" stroke="#ffffff" stroke-opacity="0.06" stroke-width="0.6"/>

      ${legend(cx, 24.4, 'ON', { size: 5.4, fill: c.isOn ? ON_GREEN : INK_DIM })}
      ${legend(cx, 60, 'OFF', { size: 5.4, fill: c.isOn ? INK_DIM : INK })}

      <!-- Mounting nut and threaded bushing -->
      <polygon points="${hex}" fill="url(#steel-${id})" stroke="#353b3e" stroke-width="0.7"/>
      <circle cx="${cx}" cy="${cy}" r="6" fill="#868f94" stroke="#3d4447" stroke-width="0.6"/>
      <circle cx="${cx}" cy="${cy}" r="3.6" fill="#0b0d0e"/>

      <!-- Bat handle: wider at the tip, with a coloured cap -->
      <polygon points="${cx - 2.2},${cy} ${cx + 2.2},${cy} ${cx + 3.6},${tipY} ${cx - 3.6},${tipY}"
               fill="url(#steel-${id})" stroke="#353b3e" stroke-width="0.6" filter="url(#shadow-${id})"/>
      <circle cx="${cx}" cy="${tipY}" r="4.4" fill="url(#cap-${id})" stroke="${darkenColor(c.leverColor, 45)}" stroke-width="0.7"/>
      <ellipse cx="${cx - 1.4}" cy="${tipY - 1.6}" rx="2.4" ry="1.6" fill="url(#gloss-${id})"/>
  `;

  const defs = `${controlDefs(id, c.leverColor)}
    <linearGradient id="tab-${id}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${darkenColor(c.terminalColor, 25)}"/>
      <stop offset="45%" stop-color="${lightenColor(c.terminalColor, 30)}"/>
      <stop offset="100%" stop-color="${darkenColor(c.terminalColor, 30)}"/>
    </linearGradient>`;
  const svg = wrapSvg(content, WIDTH, HEIGHT, defs);

  const connectionPoints: ConnectionPointDefinition[] = [
    {
      id: 'top',
      label: 'TOP',
      x: 30,
      y: 5,
      type: 'power',
      shape: 'circle',
      radius: 4,
    },
    {
      id: 'bottom',
      label: 'BTM',
      x: 30,
      y: 75,
      type: 'power',
      shape: 'circle',
      radius: 4,
    },
  ];

  return {
    svg,
    dimensions: { width: WIDTH, height: HEIGHT },
    connectionPoints,
  };
}

export default { generate, getDimensions };

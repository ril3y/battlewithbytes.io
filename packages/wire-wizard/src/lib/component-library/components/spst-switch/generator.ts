/**
 * SPST Switch SVG Generator
 *
 * Generates SVG markup for a generic Single Pole Single Throw switch
 * with realistic 3D appearance.
 */

import type { GeneratorResult, ConnectionPointDefinition } from '../../types';
import { wrapSvg } from '../../utils/svgUtils';
import { darkenColor, lightenColor } from '../../utils/colorUtils';
import { controlDefs, legend, partId, slottedScrew, INK_DIM, ON_GREEN } from '../../utils/controlParts';

export interface SPSTSwitchConfig {
  state?: 'open' | 'closed';
  bodyColor?: string;
  terminalColor?: string;
  leverColor?: string;
}

const DEFAULT_CONFIG: Required<SPSTSwitchConfig> = {
  state: 'open',
  bodyColor: '#2d3436',
  terminalColor: '#d4a574',
  leverColor: '#888888',
};

const WIDTH = 80;
const HEIGHT = 50;

export function getDimensions(): { width: number; height: number } {
  return { width: WIDTH, height: HEIGHT };
}

export function generate(config: SPSTSwitchConfig = {}): GeneratorResult {
  const c = { ...DEFAULT_CONFIG, ...config };
  const id = partId();

  const centerY = HEIGHT / 2;
  const closed = c.state === 'closed';
  const pivotX = 22;
  // Open, the blade lifts clear of the jaw.
  const bladeAngle = closed ? 0 : -24;

  const defs = `${controlDefs(id)}
    <linearGradient id="post-${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${lightenColor(c.terminalColor, 30)}"/>
      <stop offset="100%" stop-color="${darkenColor(c.terminalColor, 30)}"/>
    </linearGradient>
    <linearGradient id="blade-${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${lightenColor(c.leverColor, 45)}"/>
      <stop offset="55%" stop-color="${c.leverColor}"/>
      <stop offset="100%" stop-color="${darkenColor(c.leverColor, 35)}"/>
    </linearGradient>
    <linearGradient id="base-${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${lightenColor(c.bodyColor, 12)}"/>
      <stop offset="100%" stop-color="${darkenColor(c.bodyColor, 30)}"/>
    </linearGradient>`;

  const content = `
      <!-- Straps out to the two wire points -->
      <rect x="0" y="${centerY - 2.5}" width="14" height="5" fill="url(#post-${id})" stroke="#6d5122" stroke-width="0.5"/>
      <rect x="66" y="${centerY - 2.5}" width="14" height="5" fill="url(#post-${id})" stroke="#6d5122" stroke-width="0.5"/>

      <!-- Insulating base -->
      <rect x="7" y="14" width="66" height="22" rx="4" fill="url(#base-${id})" stroke="#0b0d0e" stroke-width="1" filter="url(#shadow-${id})"/>
      <rect x="8.5" y="15.5" width="63" height="19" rx="3" fill="none" stroke="#ffffff" stroke-opacity="0.08" stroke-width="0.8"/>

      <!-- Hinge post and the jaw the blade closes into -->
      <circle cx="${pivotX}" cy="${centerY}" r="6.5" fill="url(#post-${id})" stroke="#6d5122" stroke-width="0.6"/>
      <rect x="54" y="${centerY - 6}" width="10" height="12" rx="1.5" fill="url(#post-${id})" stroke="#6d5122" stroke-width="0.6"/>
      <rect x="54" y="${centerY - 2.2}" width="10" height="4.4" fill="#16191a" fill-opacity="0.6"/>

      <!-- Blade with an insulated grip -->
      <g transform="rotate(${bladeAngle}, ${pivotX}, ${centerY})">
        <rect x="${pivotX}" y="${centerY - 2.3}" width="40" height="4.6" rx="1.2"
              fill="url(#blade-${id})" stroke="#3d4447" stroke-width="0.5"/>
        <rect x="62" y="${centerY - 4.2}" width="13" height="8.4" rx="3.2"
              fill="#15181a" stroke="#000000" stroke-width="0.6"/>
        <rect x="64" y="${centerY - 2.8}" width="9" height="1.4" rx="0.7" fill="#ffffff" fill-opacity="0.12"/>
      </g>
      ${slottedScrew(id, pivotX, centerY, 3.4)}

      <!-- State -->
      ${legend(WIDTH / 2, 46, closed ? 'ON' : 'OFF', { size: 6, fill: closed ? ON_GREEN : INK_DIM })}
  `;

  const svg = wrapSvg(content, WIDTH, HEIGHT, defs);

  const connectionPoints: ConnectionPointDefinition[] = [
    {
      id: 'in',
      label: 'IN',
      x: 0,
      y: centerY,
      type: 'power',
      color: c.terminalColor,
      shape: 'circle',
      radius: 5,
      description: 'Input terminal',
    },
    {
      id: 'out',
      label: 'OUT',
      x: WIDTH,
      y: centerY,
      type: 'power',
      color: c.terminalColor,
      shape: 'circle',
      radius: 5,
      description: 'Output terminal',
    },
  ];

  return {
    svg,
    dimensions: { width: WIDTH, height: HEIGHT },
    connectionPoints,
  };
}

export default { generate, getDimensions };

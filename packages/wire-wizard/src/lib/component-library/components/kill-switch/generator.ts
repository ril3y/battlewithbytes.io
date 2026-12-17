/**
 * Kill Switch / Emergency Stop SVG Generator
 *
 * Generates SVG markup for an emergency stop (E-Stop) mushroom button
 * with realistic 3D appearance and safety styling.
 */

import type { GeneratorResult, ConnectionPointDefinition } from '../../types';
import { wrapSvg } from '../../utils/svgUtils';
import { darkenColor } from '../../utils/colorUtils';
import { controlDefs, legend, partId, screwTerminal, INK_DIM } from '../../utils/controlParts';

export interface KillSwitchConfig {
  type?: 'NO' | 'NC';
  isEngaged?: boolean;
  buttonColor?: string;
  showLabel?: boolean;
  labelText?: string;
}

const DEFAULT_CONFIG: Required<KillSwitchConfig> = {
  type: 'NC',
  isEngaged: false,
  buttonColor: '#e74c3c',
  showLabel: true,
  labelText: 'E-STOP',
};

const WIDTH = 80;
const HEIGHT = 100;

export function getDimensions(): { width: number; height: number } {
  return { width: WIDTH, height: HEIGHT };
}

export function generate(config: KillSwitchConfig = {}): GeneratorResult {
  const c = { ...DEFAULT_CONFIG, ...config };
  const id = partId();

  const cx = WIDTH / 2;
  const cy = 37;
  // Pushed in, the mushroom cap sits lower: smaller and darker.
  const capRadius = c.isEngaged ? 17 : 19.5;

  const content = `
      <!-- Legs down to the terminals -->
      <rect x="23" y="66" width="4" height="14" fill="url(#steel-${id})"/>
      <rect x="53" y="66" width="4" height="14" fill="url(#steel-${id})"/>

      <!-- Yellow legend plate -->
      <rect x="6" y="3" width="68" height="66" rx="8" fill="url(#plate-${id})" stroke="#8a6a08" stroke-width="1" filter="url(#shadow-${id})"/>
      <rect x="9" y="6" width="62" height="60" rx="6" fill="none" stroke="#1a1a1a" stroke-opacity="0.3" stroke-width="0.8"/>
      ${legend(cx, 13.6, 'EMERGENCY', { size: 5.2, fill: '#1a1a1a' })}
      ${legend(cx, 64.4, 'STOP', { size: 5.2, fill: '#1a1a1a' })}

      <!-- Collar and mushroom cap -->
      <circle cx="${cx}" cy="${cy}" r="21.5" fill="#15181a" stroke="#000000" stroke-width="0.8"/>
      ${c.isEngaged ? `<circle cx="${cx}" cy="${cy}" r="20.4" fill="none" stroke="#ff6a5c" stroke-width="1.4"/>` : ''}
      <circle cx="${cx}" cy="${cy}" r="${capRadius}"
              fill="url(#cap-${id})" stroke="${darkenColor(c.buttonColor, 45)}" stroke-width="0.8"/>
      <circle cx="${cx}" cy="${cy}" r="${capRadius - 4}" fill="none"
              stroke="${darkenColor(c.buttonColor, 30)}" stroke-opacity="0.55" stroke-width="0.8"/>
      <ellipse cx="${cx - 6}" cy="${cy - 8}" rx="8.5" ry="5"
               fill="url(#gloss-${id})" opacity="${c.isEngaged ? 0.4 : 0.9}"/>
      ${c.isEngaged ? `<circle cx="${cx}" cy="${cy}" r="${capRadius}" fill="#000000" opacity="0.2"/>` : ''}
      ${c.showLabel ? legend(cx, cy + 2.4, c.labelText, { size: 6.4, fill: '#ffffff', maxWidth: 26 }) : ''}

      ${screwTerminal(id, 25, 78, 13, 17)}
      ${screwTerminal(id, 55, 78, 13, 17)}
      ${legend(cx, 89, c.type, { size: 5.4, fill: INK_DIM })}
  `;

  const defs = `${controlDefs(id, c.buttonColor)}
    <linearGradient id="plate-${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffd84a"/>
      <stop offset="100%" stop-color="#e0ad12"/>
    </linearGradient>`;
  const svg = wrapSvg(content, WIDTH, HEIGHT, defs);

  const connectionPoints: ConnectionPointDefinition[] = [
    {
      id: 'nc1',
      label: 'NC1',
      x: 25,
      y: HEIGHT,
      type: 'power',
      color: '#d4a574',
      shape: 'circle',
      radius: 5,
      description: 'Normally Closed terminal 1',
    },
    {
      id: 'nc2',
      label: 'NC2',
      x: 55,
      y: HEIGHT,
      type: 'power',
      color: '#d4a574',
      shape: 'circle',
      radius: 5,
      description: 'Normally Closed terminal 2',
    },
  ];

  return {
    svg,
    dimensions: { width: WIDTH, height: HEIGHT },
    connectionPoints,
  };
}

export default { generate, getDimensions };

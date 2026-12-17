/**
 * Pushbutton Switch SVG Generator
 *
 * Draws a panel pushbutton from the front: a coloured cap in a steel bezel on a
 * dark housing, with two brass screw terminals below.
 * Supports normally-open (NO) and normally-closed (NC) configurations.
 */

import type { GeneratorResult, ConnectionPointDefinition } from '../../types';
import { wrapSvg } from '../../utils/svgUtils';
import { darkenColor } from '../../utils/colorUtils';
import { controlDefs, housing, legend, partId, screwTerminal, INK_DIM } from '../../utils/controlParts';

export interface PushbuttonConfig {
  type?: 'NO' | 'NC';
  buttonColor?: string;
  bezelColor?: string;
  isPressed?: boolean;
  label?: string;
  showLabel?: boolean;
}

const DEFAULT_CONFIG: Required<PushbuttonConfig> = {
  type: 'NO',
  buttonColor: '#3498db',
  bezelColor: '#c0c0c0',
  isPressed: false,
  label: '',
  showLabel: false,
};

const WIDTH = 60;
const HEIGHT = 80;

export function getDimensions(): { width: number; height: number } {
  return { width: WIDTH, height: HEIGHT };
}

export function generate(config: PushbuttonConfig = {}): GeneratorResult {
  const c = { ...DEFAULT_CONFIG, ...config };
  const id = partId();

  const cx = WIDTH / 2;
  const cy = 28;
  // A pressed cap sits lower in its bezel: smaller, darker, less shine.
  const capRadius = c.isPressed ? 13 : 14.2;

  const content = `
      <!-- Legs down to the terminals -->
      <rect x="19" y="50" width="4" height="12" fill="url(#steel-${id})"/>
      <rect x="37" y="50" width="4" height="12" fill="url(#steel-${id})"/>

      ${housing(id, 5, 3, 50, 50, 7)}

      <!-- Bezel, then the dark well the cap moves in -->
      <circle cx="${cx}" cy="${cy}" r="19" fill="url(#steel-${id})" stroke="#353b3e" stroke-width="0.8"/>
      <circle cx="${cx}" cy="${cy}" r="15.6" fill="#0d0f10" stroke="#000000" stroke-width="0.6"/>

      <!-- Cap -->
      <circle cx="${cx}" cy="${cy}" r="${capRadius}"
              fill="url(#cap-${id})" stroke="${darkenColor(c.buttonColor, 45)}" stroke-width="0.8"/>
      <ellipse cx="${cx - 4}" cy="${cy - 5}" rx="7" ry="4.5"
               fill="url(#gloss-${id})" opacity="${c.isPressed ? 0.35 : 0.9}"/>
      ${c.isPressed ? `<circle cx="${cx}" cy="${cy}" r="${capRadius}" fill="#000000" opacity="0.22"/>` : ''}

      ${c.showLabel && c.label ? legend(cx, cy + 2.4, c.label, { size: 6.5, fill: '#ffffff', maxWidth: 22 }) : ''}

      <!-- Contact type -->
      ${legend(51, 50, c.type, { size: 4.6, fill: INK_DIM, anchor: 'end' })}

      ${screwTerminal(id, 20, 60)}
      ${screwTerminal(id, 40, 60)}
  `;

  const svg = wrapSvg(content, WIDTH, HEIGHT, controlDefs(id, c.buttonColor));

  const connectionPoints: ConnectionPointDefinition[] = [
    {
      id: 'term1',
      label: 'T1',
      x: 20,
      y: HEIGHT,
      type: 'power',
      color: '#d4a574',
      shape: 'circle',
      radius: 5,
      description: c.type === 'NO' ? 'Common terminal' : 'NC terminal 1',
    },
    {
      id: 'term2',
      label: 'T2',
      x: 40,
      y: HEIGHT,
      type: 'power',
      color: '#d4a574',
      shape: 'circle',
      radius: 5,
      description: c.type === 'NO' ? 'NO terminal' : 'NC terminal 2',
    },
  ];

  return {
    svg,
    dimensions: { width: WIDTH, height: HEIGHT },
    connectionPoints,
  };
}

export default { generate, getDimensions };

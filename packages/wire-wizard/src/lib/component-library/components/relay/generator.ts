/**
 * Configurable Relay SVG Generator
 *
 * Generates photorealistic SVG markup for automotive relays.
 * Supports 4-pin (SPST) and 5-pin (SPDT) configurations with standard Bosch terminal numbering.
 */

import type { GeneratorResult, ConnectionPointDefinition } from '../../types';
import { wrapSvg } from '../../utils/svgUtils';
import { lightenColor, darkenColor } from '../../utils/colorUtils';
import { controlDefs, legend, partId, INK, INK_DIM } from '../../utils/controlParts';

export interface RelayConfig {
    type?: '4-pin' | '5-pin'; // 4-pin (SPST) or 5-pin (SPDT)
    voltage?: number;         // 12V vs 24V (just for label)
    amperage?: number;        // Rating (e.g. 30A, 40A)
    bodyColor?: string;       // Default black
    showSchematic?: boolean;  // Draw schematic on top
    label?: string;           // Custom label (e.g. "FAN RELAY")
}

const DEFAULT_CONFIG: Required<RelayConfig> = {
    type: '5-pin',
    voltage: 12,
    amperage: 40,
    bodyColor: '#1a1a1a',
    showSchematic: true,
    label: 'RELAY',
};

// Dimensions
const WIDTH = 100;
const HEIGHT = 100;

export function getDimensions(): { width: number; height: number } {
    return { width: WIDTH, height: HEIGHT };
}

export function generate(config: RelayConfig = {}): GeneratorResult {
    const mergedConfig = { ...DEFAULT_CONFIG, ...config };
    const { type, voltage, amperage, bodyColor, showSchematic, label } = mergedConfig;

    // Connection Points (Standard Bosch Numbering)
    // 30: Common (Power In)
    // 87: NO (Power Out)
    // 87a: NC (Power Out - 5-pin only)
    // 85: Coil Ground
    // 86: Coil Trigger

    // Geometry
    // Square body centered in 100x100
    // Body size 70x70, centered at (15, 15)
    // Terminals protrude from sides for easy wiring

    const id = partId();
    const fivePin = type === '5-pin';
    const wire = '#a9b8b2';

    const defs = `
    ${controlDefs(id)}
    <linearGradient id="body-${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${lightenColor(bodyColor, 22)}"/>
      <stop offset="55%" stop-color="${lightenColor(bodyColor, 6)}"/>
      <stop offset="100%" stop-color="${darkenColor(bodyColor, 15)}"/>
    </linearGradient>
    <linearGradient id="blade-${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#eef1f2"/>
      <stop offset="50%" stop-color="#aab2b6"/>
      <stop offset="100%" stop-color="#d5dadc"/>
    </linearGradient>
  `;

    // Blade terminals reach the edge of the drawing, where the wires attach.
    const blade = (x: number, y: number, w: number, h: number, holeX: number, holeY: number) => `
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.5" fill="url(#blade-${id})" stroke="#4a5155" stroke-width="0.6"/>
      <circle cx="${holeX}" cy="${holeY}" r="2" fill="#16191a" fill-opacity="0.55"/>`;

    let content = `
      ${blade(44, 0, 12, 22, 50, 6)}
      ${blade(44, 78, 12, 22, 50, 94)}
      ${blade(0, 44, 22, 12, 6, 50)}
      ${blade(78, 44, 22, 12, 94, 50)}

      <rect x="18" y="18" width="64" height="64" rx="7" fill="url(#body-${id})" stroke="#000000" stroke-width="1" filter="url(#shadow-${id})"/>
      <rect x="20" y="20" width="60" height="60" rx="5.5" fill="none" stroke="#ffffff" stroke-opacity="0.1" stroke-width="0.8"/>
    `;

    if (showSchematic) {
        // The arm rests on 87a (normally closed). With four pins it rests open.
        const armX = fivePin ? 38.6 : 42;
        const armY = fivePin ? 38.6 : 40;
        // Where the coil lead crosses the arm it hops over: no connection.
        const hopX = 50 - ((50 - armX) * (68 - 50)) / (68 - armY);
        content += `
        <g stroke="${wire}" stroke-width="1.2" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <!-- Coil, 85 to 86 -->
          <path d="M18 50 L24 50"/>
          <rect x="24" y="45" width="14" height="10" rx="1"/>
          <path d="M24 55 L38 45" stroke-width="0.8"/>
          <path d="M38 50 L${(hopX - 2.5).toFixed(2)} 50 A2.5 2.5 0 0 1 ${(hopX + 2.5).toFixed(2)} 50 L82 50"/>
          <!-- Contact, 30 to 87 -->
          <path d="M50 82 L50 68"/>
          <path d="M50 68 L${armX} ${armY}"/>
          <path d="M50 18 L50 30"/>
          <path d="M46 30 L54 30"/>
        </g>
        <circle cx="50" cy="68" r="1.7" fill="${wire}"/>`;
    }

    if (fivePin) {
        content += `
        <circle cx="35" cy="35" r="4.6" fill="url(#brass-${id})" stroke="#6d5122" stroke-width="0.6"/>
        ${legend(35, 27.6, '87a', { size: 5, fill: INK })}`;
    }

    // Terminal numbers sit beside their blades, clear of the wire dots.
    content += `
      ${legend(59, 12, '87', { size: 6.5, anchor: 'start' })}
      ${legend(59, 95, '30', { size: 6.5, anchor: 'start' })}
      ${legend(9, 41, '85', { size: 6.5 })}
      ${legend(91, 41, '86', { size: 6.5 })}
      ${legend(66, 29.5, label || 'RELAY', { size: 5.5, maxWidth: 25 })}
      ${legend(66, 76, `${voltage}V ${amperage}A`, { size: 4.8, fill: INK_DIM, maxWidth: 25 })}
    `;

    // Wiring Definitions
    const connectionPoints: ConnectionPointDefinition[] = [
        {
            id: 'term-30',
            label: '30',
            x: 50,
            y: 100, // Bottom edge
            type: 'power',
            shape: 'blade',
            description: 'Common (Power In)',
        },
        {
            id: 'term-87',
            label: '87',
            x: 50,
            y: 0, // Top edge
            type: 'power',
            shape: 'blade',
            description: 'Normally Open (NO) - Power Out',
        },
        {
            id: 'term-85',
            label: '85',
            x: 0, // Left edge
            y: 50,
            type: 'signal',
            shape: 'blade',
            description: 'Coil Ground',
        },
        {
            id: 'term-86',
            label: '86',
            x: 100, // Right edge
            y: 50,
            type: 'signal',
            shape: 'blade',
            description: 'Coil Trigger (Switch)',
        }
    ];

    if (type === '5-pin') {
        connectionPoints.push({
            id: 'term-87a',
            label: '87a',
            x: 35,
            y: 35, // On the body, somewhat inset? Or should we protrude it?
            // If we protrude, where? Top-Left corner?
            // Let's update geometry to protrude terminal for 87a
            // x=0, y=20 ? Or Top-Left corner 0,0?
            // Standard relay socket: 87a is center.
            // Let's keep it inset on the body for now, or maybe push it to corner.
            // Let's put it on the body similar to sense terminals on shunt.
            type: 'power',
            shape: 'blade',
            description: 'Normally Closed (NC) - Power Out',
        });
    }

    return {
        svg: wrapSvg(content, WIDTH, HEIGHT, defs),
        dimensions: { width: WIDTH, height: HEIGHT },
        connectionPoints
    };
}

export default { generate, getDimensions };

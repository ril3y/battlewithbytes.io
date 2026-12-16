/**
 * Component Library Entry Point
 *
 * Central registry for all modular components.
 * Components are organized in self-contained folders with:
 * - metadata.ts: Component metadata and configuration schema
 * - generator.ts: SVG generation logic using shared utilities
 *
 * To add a new component:
 * 1. Create a folder in /components/{component-id}/
 * 2. Add metadata.ts exporting its ComponentMetadata (id = folder name)
 * 3. Add generator.ts implementing the GeneratorResult interface
 * 4. Import both and register them in RAW_REGISTRY below
 *
 * Generator output is sanitized centrally (see withFrameworkFields); still
 * escape free text with escapeXml so labels like "R&D" render.
 */

import type { ComponentDefinition, ConfigField, ConnectionPointDefinition, GeneratorResult } from './types';
import { sanitizeSvg } from './utils/sanitizeSvg';
import { normalizeConfig } from './normalizeConfig';
export { normalizeConfig, maxArrayItems } from './normalizeConfig';

// Import component generators - Power Distribution
import { generate as generateBusBar, getDimensions as getBusBarDimensions } from './components/bus-bar/generator';
import { generate as generatePowerBusBar, getDimensions as getPowerBusBarDimensions } from './components/power-bus-bar/generator';
import { generate as generateCurrentShunt, getDimensions as getCurrentShuntDimensions } from './components/current-shunt/generator';
import { generate as generateFuseBlock, getDimensions as getFuseBlockDimensions } from './components/fuse-block/generator';
import { generate as generateInlineFuse, getDimensions as getInlineFuseDimensions } from './components/inline-fuse/generator';
import { generate as generateHeavyDutyFuse, getDimensions as getHeavyDutyFuseDimensions } from './components/heavy-duty-fuse/generator';
import { generate as generateDCDCConverter, getDimensions as getDCDCConverterDimensions } from './components/dc-dc-converter/generator';
import { generate as generateDalyBMS, getDimensions as getDalyBMSDimensions } from './components/daly-bms/generator';

// Import component generators - Relays & Switches
import { generate as generatePrechargeResistor, getDimensions as getPrechargeResistorDimensions } from './components/precharge-resistor/generator';
import { generate as generateFlybackDiode, getDimensions as getFlybackDiodeDimensions } from './components/flyback-diode/generator';
import { generate as generateRelay, getDimensions as getRelayDimensions } from './components/relay/generator';
import { generate as generateToggleSwitch, getDimensions as getToggleSwitchDimensions } from './components/toggle-switch/generator';
import { generate as generateIgnitionKeySwitch, getDimensions as getIgnitionKeySwitchDimensions } from './components/ignition-key-switch/generator';
import { generate as generateDCContactor, getDimensions as getDCContactorDimensions } from './components/dc-contactor/generator';

// Import component generators - Lighting
import { generate as generateLEDHeadlight, getDimensions as getLEDHeadlightDimensions } from './components/led-headlight/generator';

// Import component generators - Solar
import { generate as generateRenogyMPPT, getDimensions as getRenogyMPPTDimensions } from './components/renogy-mppt/generator';
import { generate as generateSolarPanel, getDimensions as getSolarPanelDimensions } from './components/solar-panel/generator';

// Import component generators - Motor Control
import { generate as generateKellyKLS, getDimensions as getKellyKLSDimensions } from './components/kelly-kls/generator';
import { generate as generateHubMotor, getDimensions as getHubMotorDimensions } from './components/hub-motor/generator';

// Import component generators - Microcontrollers
import { generate as generateESP32DevKit, getDimensions as getESP32DevKitDimensions } from './components/esp32-devkit/generator';
import { generate as generateSHCA1600, getDimensions as getSHCA1600Dimensions } from './components/shca-1600-4/generator';

// Import component generators - Generic Switches & Controls
import { generate as generateBatteryDisconnect, getDimensions as getBatteryDisconnectDimensions } from './components/battery-disconnect/generator';
import { generate as generatePushbutton, getDimensions as getPushbuttonDimensions } from './components/pushbutton/generator';
import { generate as generateSPSTSwitch, getDimensions as getSPSTSwitchDimensions } from './components/spst-switch/generator';
import { generate as generateKillSwitch, getDimensions as getKillSwitchDimensions } from './components/kill-switch/generator';

// Import component generators - Generic Passive Components
import { generate as generateBatterySymbol, getDimensions as getBatterySymbolDimensions } from './components/battery-symbol/generator';
import { generate as generateDiode, getDimensions as getDiodeDimensions } from './components/diode/generator';
import { generate as generateGroundSymbol, getDimensions as getGroundSymbolDimensions } from './components/ground-symbol/generator';
import { generate as generateCircuitBreaker, getDimensions as getCircuitBreakerDimensions } from './components/circuit-breaker/generator';
import { generate as generateLEDIndicator, getDimensions as getLEDIndicatorDimensions } from './components/led-indicator/generator';

// Import component generators - Generic Connectors & Terminals
import { generate as generateAndersonConnector, getDimensions as getAndersonConnectorDimensions } from './components/anderson-connector/generator';
import { generate as generateTerminalBlock, getDimensions as getTerminalBlockDimensions } from './components/terminal-block/generator';
import { generate as generateXTConnector, getDimensions as getXTConnectorDimensions } from './components/xt-connector/generator';
import { generate as generateRingTerminal, getDimensions as getRingTerminalDimensions } from './components/ring-terminal/generator';
import { generate as generateWireJunction, getDimensions as getWireJunctionDimensions } from './components/wire-junction/generator';

// NOTE: the custom-svg generator is not imported here — it is re-exported
// directly from its module further down (see the `export { ... } from
// './components/custom-svg/generator'` block).

// Component metadata (one file per component, next to its generator)
import { BUS_BAR_METADATA } from './components/bus-bar/metadata';
import { POWER_BUS_BAR_METADATA } from './components/power-bus-bar/metadata';
import { CURRENT_SHUNT_METADATA } from './components/current-shunt/metadata';
import { FUSE_BLOCK_METADATA } from './components/fuse-block/metadata';
import { INLINE_FUSE_METADATA } from './components/inline-fuse/metadata';
import { HEAVY_DUTY_FUSE_METADATA } from './components/heavy-duty-fuse/metadata';
import { DC_DC_CONVERTER_METADATA } from './components/dc-dc-converter/metadata';
import { DALY_BMS_METADATA } from './components/daly-bms/metadata';
import { PRECHARGE_RESISTOR_METADATA } from './components/precharge-resistor/metadata';
import { FLYBACK_DIODE_METADATA } from './components/flyback-diode/metadata';
import { RELAY_METADATA } from './components/relay/metadata';
import { TOGGLE_SWITCH_METADATA } from './components/toggle-switch/metadata';
import { IGNITION_KEY_SWITCH_METADATA } from './components/ignition-key-switch/metadata';
import { DC_CONTACTOR_METADATA } from './components/dc-contactor/metadata';
import { LED_HEADLIGHT_METADATA } from './components/led-headlight/metadata';
import { RENOGY_MPPT_METADATA } from './components/renogy-mppt/metadata';
import { SOLAR_PANEL_METADATA } from './components/solar-panel/metadata';
import { KELLY_KLS_METADATA } from './components/kelly-kls/metadata';
import { HUB_MOTOR_METADATA } from './components/hub-motor/metadata';
import { SHCA_1600_4_METADATA } from './components/shca-1600-4/metadata';
import { ESP32_DEVKIT_METADATA } from './components/esp32-devkit/metadata';
import { BATTERY_DISCONNECT_METADATA } from './components/battery-disconnect/metadata';
import { PUSHBUTTON_METADATA } from './components/pushbutton/metadata';
import { SPST_SWITCH_METADATA } from './components/spst-switch/metadata';
import { KILL_SWITCH_METADATA } from './components/kill-switch/metadata';
import { BATTERY_SYMBOL_METADATA } from './components/battery-symbol/metadata';
import { DIODE_METADATA } from './components/diode/metadata';
import { GROUND_SYMBOL_METADATA } from './components/ground-symbol/metadata';
import { CIRCUIT_BREAKER_METADATA } from './components/circuit-breaker/metadata';
import { LED_INDICATOR_METADATA } from './components/led-indicator/metadata';
import { ANDERSON_CONNECTOR_METADATA } from './components/anderson-connector/metadata';
import { TERMINAL_BLOCK_METADATA } from './components/terminal-block/metadata';
import { XT_CONNECTOR_METADATA } from './components/xt-connector/metadata';
import { RING_TERMINAL_METADATA } from './components/ring-terminal/metadata';
import { WIRE_JUNCTION_METADATA } from './components/wire-junction/metadata';


// ============================================================================
// Component Registry — framework field wrappers
// ============================================================================

/**
 * Framework-level config field keys that the wrapper auto-injects into every
 * component's config schema. Code that reads/writes these reserves them so
 * they don't collide with component-specific keys.
 */
export const FRAMEWORK_CONFIG_KEYS = ['scale', 'wiresOnTop'] as const;
export type FrameworkConfigKey = (typeof FRAMEWORK_CONFIG_KEYS)[number];

/**
 * Auto-injected `scale` config field. Every registered component picks this up
 * via `withFrameworkFields`, so generators don't have to handle scaling themselves.
 *
 * 100% is the maximum (the component's native size). Smaller values shrink it.
 */
const SCALE_FIELD: ConfigField = {
  type: 'select',
  label: 'Scale',
  default: 1,
  options: [
    { value: 0.1, label: '10%' },
    { value: 0.2, label: '20%' },
    { value: 0.3, label: '30%' },
    { value: 0.4, label: '40%' },
    { value: 0.5, label: '50%' },
    { value: 0.6, label: '60%' },
    { value: 0.7, label: '70%' },
    { value: 0.8, label: '80%' },
    { value: 0.9, label: '90%' },
    { value: 1, label: '100%' },
  ],
  description: 'Display scale relative to the component\'s native size (100% = native)',
};

const SCALE_BOUNDS = { min: 0.1, max: 1 };

/**
 * Auto-injected `wiresOnTop` field. Storage lives on `Block.wiresOnTop`
 * (so `WireLayers` keeps working unchanged); `useComponentConfig` is the
 * single point that copies the form value to/from that field.
 */
const WIRES_ON_TOP_FIELD: ConfigField = {
  type: 'boolean',
  label: 'Wires on Top',
  default: true,
  description: 'Render wires connected to this component above its body (so they\'re not hidden underneath)',
};

function clampScale(raw: unknown): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n) || n <= 0) return 1;
  return Math.min(SCALE_BOUNDS.max, Math.max(SCALE_BOUNDS.min, n));
}

/**
 * Default connection-point color by type. Used when a generator doesn't
 * specify a color explicitly. All chosen to be visible on the app's dark
 * canvas background.
 */
const DEFAULT_POINT_COLOR_BY_TYPE: Record<ConnectionPointDefinition['type'], string> = {
  power: '#ff5252',   // red
  ground: '#9aa0a6',  // medium gray (pure black would be invisible on dark bg)
  signal: '#4aa3ff',  // blue
  sense: '#ff8800',   // orange
  data: '#2ecc71',    // green
};

/**
 * Apply the default-by-type color to any connection point that doesn't already
 * have one. Generators stay free to override with a specific color.
 */
function applyDefaultPointColors(result: GeneratorResult): GeneratorResult {
  return {
    ...result,
    connectionPoints: result.connectionPoints.map((cp) =>
      cp.color ? cp : { ...cp, color: DEFAULT_POINT_COLOR_BY_TYPE[cp.type] ?? '#9aa0a6' },
    ),
  };
}

/**
 * Strip framework-only keys from a config object before passing it to a
 * generator (which doesn't know about them).
 */
function stripFrameworkKeys(config: Record<string, unknown> | undefined): Record<string, unknown> {
  if (!config) return {};
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(config)) {
    if (!(FRAMEWORK_CONFIG_KEYS as readonly string[]).includes(k)) {
      out[k] = v;
    }
  }
  return out;
}

/**
 * Apply uniform scaling to a generator's output. Stretches the outer SVG via
 * its width/height attributes (viewBox stays at native), and multiplies every
 * connection-point coordinate by the same factor.
 */
function applyScaleToResult(result: GeneratorResult, scale: number): GeneratorResult {
  if (scale === 1) return result;
  const W = result.dimensions.width * scale;
  const H = result.dimensions.height * scale;
  // Replace just the outer <svg ... width="..." height="..." attrs. The
  // non-greedy [^>]*? stops at the first '>', so this never touches inner
  // <svg>/<rect>/etc. width attributes.
  const svg = result.svg
    .replace(/(<svg\b[^>]*?)\bwidth="[^"]*"/, `$1width="${W}"`)
    .replace(/(<svg\b[^>]*?)\bheight="[^"]*"/, `$1height="${H}"`);
  return {
    svg,
    dimensions: { width: W, height: H },
    connectionPoints: result.connectionPoints.map((cp) => ({
      ...cp,
      x: cp.x * scale,
      y: cp.y * scale,
    })),
  };
}

/**
 * Generators also read optional keys the schema does not declare (spacing,
 * styling), which normalizeConfig passes through; a bad one can still yield
 * NaN geometry. Refuse it here rather than let NaN reach the diagram, where
 * autosave and the loader reject it.
 */
function assertFiniteDimensions(id: string, d: { width: number; height: number }): void {
  if (!Number.isFinite(d.width) || !Number.isFinite(d.height) || d.width < 0 || d.height < 0) {
    throw new Error(`Component ${id} produced invalid dimensions (${d.width} x ${d.height})`);
  }
}

function assertFiniteResult(id: string, result: GeneratorResult): void {
  assertFiniteDimensions(id, result.dimensions);
  for (const cp of result.connectionPoints) {
    if (!Number.isFinite(cp.x) || !Number.isFinite(cp.y)) {
      throw new Error(`Component ${id} produced connection point ${cp.id} at (${cp.x}, ${cp.y})`);
    }
  }
}

/**
 * Wrap a raw component definition with framework-level config fields. Auto-
 * injects `scale` (size) and `wiresOnTop` (rendering layer) into the config
 * schema, scales the generator's output uniformly, and strips framework keys
 * from the config object before forwarding to the generator.
 */
function withFrameworkFields(def: ComponentDefinition): ComponentDefinition {
  return {
    metadata: {
      ...def.metadata,
      config: {
        ...def.metadata.config,
        scale: SCALE_FIELD,
        wiresOnTop: WIRES_ON_TOP_FIELD,
      },
    },
    generate: (config) => {
      const scale = clampScale(config?.scale ?? 1);
      // Bound counts and coerce types first: config comes from diagram JSON
      // and generators loop on it.
      const native = def.generate(normalizeConfig(def.metadata.config, stripFrameworkKeys(config)));
      const result = applyDefaultPointColors(applyScaleToResult(native, scale));
      assertFiniteResult(def.metadata.id, result);
      // Generators interpolate user-supplied config into markup that is later
      // inserted as HTML; sanitize at the single exit point.
      return { ...result, svg: sanitizeSvg(result.svg) };
    },
    getDimensions: def.getDimensions
      ? (config) => {
          const scale = clampScale(config?.scale ?? 1);
          const d = def.getDimensions!(normalizeConfig(def.metadata.config, stripFrameworkKeys(config)));
          const scaled = { width: d.width * scale, height: d.height * scale };
          assertFiniteDimensions(def.metadata.id, scaled);
          return scaled;
        }
      : undefined,
  };
}

// ============================================================================
// Component Registry
// ============================================================================

/**
 * Raw, un-scaled component entries. Public consumers use COMPONENT_REGISTRY
 * (declared below) which wraps each entry with `withScale`.
 */
const RAW_REGISTRY: Record<string, ComponentDefinition> = {
  // Power Distribution
  'bus-bar': {
    metadata: BUS_BAR_METADATA,
    generate: generateBusBar,
    getDimensions: getBusBarDimensions,
  },
  'power-bus-bar': {
    metadata: POWER_BUS_BAR_METADATA,
    generate: generatePowerBusBar,
    getDimensions: getPowerBusBarDimensions,
  },
  'current-shunt': {
    metadata: CURRENT_SHUNT_METADATA,
    generate: generateCurrentShunt,
    getDimensions: getCurrentShuntDimensions,
  },
  'fuse-block': {
    metadata: FUSE_BLOCK_METADATA,
    generate: generateFuseBlock,
    getDimensions: getFuseBlockDimensions,
  },
  'inline-fuse': {
    metadata: INLINE_FUSE_METADATA,
    generate: generateInlineFuse,
    getDimensions: getInlineFuseDimensions,
  },
  'heavy-duty-fuse': {
    metadata: HEAVY_DUTY_FUSE_METADATA,
    generate: generateHeavyDutyFuse,
    getDimensions: getHeavyDutyFuseDimensions,
  },
  'dc-dc-converter': {
    metadata: DC_DC_CONVERTER_METADATA,
    generate: generateDCDCConverter,
    getDimensions: getDCDCConverterDimensions,
  },
  'daly-bms': {
    metadata: DALY_BMS_METADATA,
    generate: generateDalyBMS,
    getDimensions: getDalyBMSDimensions,
  },
  // Relays & Switches
  'relay': {
    metadata: RELAY_METADATA,
    generate: generateRelay,
    getDimensions: getRelayDimensions,
  },
  'toggle-switch': {
    metadata: TOGGLE_SWITCH_METADATA,
    generate: generateToggleSwitch,
    getDimensions: getToggleSwitchDimensions,
  },
  'ignition-key-switch': {
    metadata: IGNITION_KEY_SWITCH_METADATA,
    generate: generateIgnitionKeySwitch,
    getDimensions: getIgnitionKeySwitchDimensions,
  },
  'dc-contactor': {
    metadata: DC_CONTACTOR_METADATA,
    generate: generateDCContactor,
    getDimensions: getDCContactorDimensions,
  },
  'precharge-resistor': {
    metadata: PRECHARGE_RESISTOR_METADATA,
    generate: generatePrechargeResistor,
    getDimensions: getPrechargeResistorDimensions,
  },
  'flyback-diode': {
    metadata: FLYBACK_DIODE_METADATA,
    generate: generateFlybackDiode,
    getDimensions: getFlybackDiodeDimensions,
  },
  // Lighting
  'led-headlight': {
    metadata: LED_HEADLIGHT_METADATA,
    generate: generateLEDHeadlight,
    getDimensions: getLEDHeadlightDimensions,
  },
  // Solar
  'renogy-mppt': {
    metadata: RENOGY_MPPT_METADATA,
    generate: generateRenogyMPPT,
    getDimensions: getRenogyMPPTDimensions,
  },
  'solar-panel': {
    metadata: SOLAR_PANEL_METADATA,
    generate: generateSolarPanel,
    getDimensions: getSolarPanelDimensions,
  },
  // Motor Control
  'kelly-kls': {
    metadata: KELLY_KLS_METADATA,
    generate: generateKellyKLS,
    getDimensions: getKellyKLSDimensions,
  },
  'hub-motor': {
    metadata: HUB_MOTOR_METADATA,
    generate: generateHubMotor,
    getDimensions: getHubMotorDimensions,
  },
  // Microcontrollers
  'esp32-devkit': {
    metadata: ESP32_DEVKIT_METADATA,
    generate: generateESP32DevKit,
    getDimensions: getESP32DevKitDimensions,
  },
  // Car audio amplifier(s)
  'shca-1600-4': {
    metadata: SHCA_1600_4_METADATA,
    generate: generateSHCA1600,
    getDimensions: getSHCA1600Dimensions,
  },
  // Generic Switches & Controls
  'battery-disconnect': {
    metadata: BATTERY_DISCONNECT_METADATA,
    generate: generateBatteryDisconnect,
    getDimensions: getBatteryDisconnectDimensions,
  },
  'pushbutton': {
    metadata: PUSHBUTTON_METADATA,
    generate: generatePushbutton,
    getDimensions: getPushbuttonDimensions,
  },
  'spst-switch': {
    metadata: SPST_SWITCH_METADATA,
    generate: generateSPSTSwitch,
    getDimensions: getSPSTSwitchDimensions,
  },
  'kill-switch': {
    metadata: KILL_SWITCH_METADATA,
    generate: generateKillSwitch,
    getDimensions: getKillSwitchDimensions,
  },
  // Generic Passive Components
  'battery-symbol': {
    metadata: BATTERY_SYMBOL_METADATA,
    generate: generateBatterySymbol,
    getDimensions: getBatterySymbolDimensions,
  },
  'diode': {
    metadata: DIODE_METADATA,
    generate: generateDiode,
    getDimensions: getDiodeDimensions,
  },
  'ground-symbol': {
    metadata: GROUND_SYMBOL_METADATA,
    generate: generateGroundSymbol,
    getDimensions: getGroundSymbolDimensions,
  },
  'circuit-breaker': {
    metadata: CIRCUIT_BREAKER_METADATA,
    generate: generateCircuitBreaker,
    getDimensions: getCircuitBreakerDimensions,
  },
  'led-indicator': {
    metadata: LED_INDICATOR_METADATA,
    generate: generateLEDIndicator,
    getDimensions: getLEDIndicatorDimensions,
  },
  // Generic Connectors & Terminals
  'anderson-connector': {
    metadata: ANDERSON_CONNECTOR_METADATA,
    generate: generateAndersonConnector,
    getDimensions: getAndersonConnectorDimensions,
  },
  'terminal-block': {
    metadata: TERMINAL_BLOCK_METADATA,
    generate: generateTerminalBlock,
    getDimensions: getTerminalBlockDimensions,
  },
  'xt-connector': {
    metadata: XT_CONNECTOR_METADATA,
    generate: generateXTConnector,
    getDimensions: getXTConnectorDimensions,
  },
  'ring-terminal': {
    metadata: RING_TERMINAL_METADATA,
    generate: generateRingTerminal,
    getDimensions: getRingTerminalDimensions,
  },
  'wire-junction': {
    metadata: WIRE_JUNCTION_METADATA,
    generate: generateWireJunction,
    getDimensions: getWireJunctionDimensions,
  },
};

/**
 * Public registry — every entry has framework config fields (`scale`,
 * `wiresOnTop`) auto-injected and its generate/getDimensions wrapped to apply
 * the chosen scale uniformly.
 */
export const COMPONENT_REGISTRY: Record<string, ComponentDefinition> = Object.fromEntries(
  Object.entries(RAW_REGISTRY).map(([id, def]) => [id, withFrameworkFields(def)]),
);

// ============================================================================
// Public API
// ============================================================================

/**
 * Get all registered components
 */
export function getAllComponents(): ComponentDefinition[] {
  return Object.values(COMPONENT_REGISTRY);
}

/**
 * Get components grouped by category
 */
export function getComponentsByCategory(): Record<string, ComponentDefinition[]> {
  const grouped: Record<string, ComponentDefinition[]> = {};

  for (const component of Object.values(COMPONENT_REGISTRY)) {
    const category = component.metadata.category;
    if (!grouped[category]) {
      grouped[category] = [];
    }
    grouped[category].push(component);
  }

  return grouped;
}

/**
 * Get a component by ID
 */
export function getComponent(id: string): ComponentDefinition | undefined {
  return COMPONENT_REGISTRY[id];
}

/**
 * Generate SVG for a component with given config.
 *
 * Browser-only: the returned SVG is sanitized with DOMParser/XMLSerializer, so
 * this throws UnsafeSvgError where no DOM exists (plain Node, React server
 * rendering). Call it from effects or event handlers, as the editor does; for
 * tests use a DOM environment such as jsdom. getComponentDimensions does not
 * need a DOM.
 */
export function generateComponent(id: string, config: Record<string, unknown> = {}): GeneratorResult {
  const component = COMPONENT_REGISTRY[id];
  if (!component) {
    throw new Error(`Unknown component: ${id}`);
  }
  return component.generate(config);
}

/**
 * Get component dimensions without generating full SVG
 */
export function getComponentDimensions(id: string, config: Record<string, unknown> = {}): { width: number; height: number } {
  const component = COMPONENT_REGISTRY[id];
  if (!component) {
    throw new Error(`Unknown component: ${id}`);
  }
  if (component.getDimensions) {
    return component.getDimensions(config);
  }
  // Fall back to generating and extracting dimensions
  const result = component.generate(config);
  return result.dimensions;
}

/**
 * Search components by name, description, or tags. Empty query returns all.
 */
export function searchComponents(query: string): ComponentDefinition[] {
  const q = query.toLowerCase().trim();
  if (!q) return Object.values(COMPONENT_REGISTRY);

  return Object.values(COMPONENT_REGISTRY).filter((c) => {
    const m = c.metadata;
    if (m.name.toLowerCase().includes(q)) return true;
    if (m.description.toLowerCase().includes(q)) return true;
    if (m.id.toLowerCase().includes(q)) return true;
    if (m.tags?.some((t) => t.toLowerCase().includes(q))) return true;
    return false;
  });
}

// Re-export types
export * from './types';
export * from './utils';

// Export custom SVG generator for user-provided components
export {
  generate as generateCustomSVG,
  getDimensions as getCustomSVGDimensions,
  createFromUrl as createCustomSVGFromUrl,
} from './components/custom-svg/generator';
export type { CustomSVGConfig } from './components/custom-svg/generator';

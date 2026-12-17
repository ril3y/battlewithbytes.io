/**
 * Shape validation for diagram data that arrives from outside the editor:
 * localStorage, imported files, the embed route (?src= / ?d=) and viewer props.
 *
 * The canvas assumes the DiagramData types hold (it maps over arrays and does
 * arithmetic on coordinates), so a malformed diagram would otherwise crash
 * rendering or poison autosave. Only the fields the types declare are checked;
 * unknown extra keys are kept so newer files still load.
 */

import type { DiagramData } from './types';
import { isSafeColor } from './safeColor';
import { isKnownGauge } from '../wires/wireGaugeUtils';

export class DiagramValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DiagramValidationError';
  }
}

type Rec = Record<string, unknown>;

const BLOCK_SHAPES = ['rectangle', 'circle', 'rounded'];
const POINT_SHAPES = ['circle', 'rectangle', 'blade', 'ring', 'spade'];
const WIRE_LAYERS = ['top', 'bottom'];

function fail(path: string, expected: string, value: unknown): never {
  const got = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
  throw new DiagramValidationError(`${path}: expected ${expected}, got ${got}`);
}

function isRecord(value: unknown): value is Rec {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function record(value: unknown, path: string): Rec {
  if (!isRecord(value)) fail(path, 'an object', value);
  return value;
}

function array(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) fail(path, 'an array', value);
  return value;
}

function str(obj: Rec, key: string, path: string, optional = false): void {
  const v = obj[key];
  if (v === undefined && optional) return;
  if (typeof v !== 'string') fail(`${path}.${key}`, 'a string', v);
}

function num(obj: Rec, key: string, path: string, optional = false): void {
  const v = obj[key];
  if (v === undefined && optional) return;
  if (typeof v !== 'number' || !Number.isFinite(v)) fail(`${path}.${key}`, 'a finite number', v);
}

function bool(obj: Rec, key: string, path: string): void {
  const v = obj[key];
  if (v !== undefined && typeof v !== 'boolean') fail(`${path}.${key}`, 'a boolean', v);
}

function oneOf(obj: Rec, key: string, allowed: string[], path: string, optional = false): void {
  const v = obj[key];
  if (v === undefined && optional) return;
  if (typeof v !== 'string' || !allowed.includes(v)) fail(`${path}.${key}`, `one of ${allowed.join(', ')}`, v);
}

function color(obj: Rec, key: string, path: string, optional = false): void {
  const v = obj[key];
  if (v === undefined && optional) return;
  // Rendered straight into SVG fill/stroke: url(...) or var(...) would make
  // the browser fetch external resources.
  if (!isSafeColor(v)) fail(`${path}.${key}`, 'a CSS color (hex, rgb(), hsl() or keyword)', v);
}

function gauge(obj: Rec, key: string, path: string, optional = false): void {
  const v = obj[key];
  if (v === undefined && optional) return;
  if (!isKnownGauge(v)) fail(`${path}.${key}`, "an AWG gauge such as '10 AWG'", v);
}

const SIGNAL_TYPES = ['power', 'ground', 'signal', 'data', 'analog', 'pwm', 'rf'];
const PINOUT_SHAPES = ['rectangle', 'circle', 'auto'];
const NUMBERING_MODES = ['manual', 'sequential', 'row-col', 'col-row'];

function stringArray(obj: Rec, key: string, path: string): void {
  if (obj[key] === undefined) return;
  array(obj[key], `${path}.${key}`).forEach((v, i) => {
    if (typeof v !== 'string') fail(`${path}.${key}[${i}]`, 'a string', v);
  });
}

/** Optional number that must be at least `min` (grid sizes, radii, pin numbers). */
function atLeast(obj: Rec, key: string, min: number, path: string): void {
  const v = obj[key];
  if (v === undefined) return;
  num(obj, key, path);
  if ((v as number) < min) fail(`${path}.${key}`, `a number >= ${min}`, v);
}

function pinout(value: unknown, path: string): void {
  const p = record(value, path);
  oneOf(p, 'shape', PINOUT_SHAPES, path);
  for (const key of ['rows', 'cols', 'ringRadius']) atLeast(p, key, 1, path);
  oneOf(p, 'numberingMode', NUMBERING_MODES, path, true);
}

function conductor(value: unknown, path: string): void {
  const c = record(value, path);
  for (const key of ['id', 'fromInternalPinId', 'toInternalPinId']) str(c, key, path);
  color(c, 'color', path, true);
  for (const key of ['label', 'netName']) str(c, key, path, true);
  gauge(c, 'gauge', path, true);
}

function point(value: unknown, path: string): void {
  const p = record(value, path);
  num(p, 'x', path);
  num(p, 'y', path);
}

function connectionPoint(value: unknown, path: string): void {
  const cp = record(value, path);
  str(cp, 'id', path);
  num(cp, 'x', path);
  num(cp, 'y', path);
  str(cp, 'label', path);
  color(cp, 'color', path);
  str(cp, 'description', path, true);
  str(cp, 'generatorId', path, true);
  for (const key of ['voltage', 'currentRating', 'labelOffsetX', 'labelOffsetY', 'labelRotation', 'radius']) {
    num(cp, key, path, true);
  }
  oneOf(cp, 'shape', POINT_SHAPES, path, true);
  for (const key of ['isGenerated', 'hidden', 'isBusPort']) bool(cp, key, path);
  atLeast(cp, 'pinNumber', 0, path);
  oneOf(cp, 'signalType', SIGNAL_TYPES, path, true);
  stringArray(cp, 'internalPinIds', path);
  stringArray(cp, 'overrides', path);
}

function block(value: unknown, path: string): void {
  const b = record(value, path);
  str(b, 'id', path);
  for (const key of ['x', 'y', 'width', 'height']) num(b, key, path);
  str(b, 'label', path);
  color(b, 'color', path);
  oneOf(b, 'shape', BLOCK_SHAPES, path);
  array(b.connectionPoints, `${path}.connectionPoints`).forEach((cp, i) =>
    connectionPoint(cp, `${path}.connectionPoints[${i}]`),
  );
  for (const key of ['svgComponent', 'svgViewBox', 'componentType']) str(b, key, path, true);
  if (b.componentConfig !== undefined) record(b.componentConfig, `${path}.componentConfig`);
  if (b.pinout !== undefined) pinout(b.pinout, `${path}.pinout`);
  for (const key of ['labelOffsetX', 'labelOffsetY', 'labelRotation', 'rotation', 'geometryVersion']) num(b, key, path, true);
  for (const key of ['showLabel', 'showConnectionLabels', 'wiresOnTop', 'locked', 'flipH', 'flipV']) bool(b, key, path);
}

function wire(value: unknown, path: string): void {
  const w = record(value, path);
  str(w, 'id', path);
  color(w, 'color', path);
  array(w.bendPoints, `${path}.bendPoints`).forEach((p, i) => point(p, `${path}.bendPoints[${i}]`));
  for (const key of [
    'fromBlockId', 'fromPointId', 'toBlockId', 'toPointId', 'label', 'netName', 'busGroupId',
    'fromInternalPinId', 'toInternalPinId',
  ]) {
    str(w, key, path, true);
  }
  for (const key of [
    'fromJunctionX', 'fromJunctionY', 'fromLooseX', 'fromLooseY',
    'toJunctionX', 'toJunctionY', 'toLooseX', 'toLooseY',
    'labelOffsetX', 'labelOffsetY', 'netNameRotation', 'busConvergeStart', 'busConvergeEnd',
  ]) {
    num(w, key, path, true);
  }
  gauge(w, 'wireGauge', path, true);
  for (const key of ['isSelected', 'showColoredStripes']) bool(w, key, path);
  if (w.segmentGauges !== undefined) {
    array(w.segmentGauges, `${path}.segmentGauges`).forEach((g, i) => {
      const gp = `${path}.segmentGauges[${i}]`;
      const sg = record(g, gp);
      num(sg, 'segmentIndex', gp);
      gauge(sg, 'gauge', gp);
    });
  }
  oneOf(w, 'wireLayer', WIRE_LAYERS, path, true);
  if (w.conductors !== undefined) {
    array(w.conductors, `${path}.conductors`).forEach((c, i) => conductor(c, `${path}.conductors[${i}]`));
  }
}

/**
 * Check that `input` is a well-formed diagram and return it typed.
 * Throws DiagramValidationError naming the first bad field.
 */
export function parseDiagram(input: unknown): DiagramData {
  const d = record(input, 'diagram');
  array(d.blocks, 'blocks').forEach((b, i) => block(b, `blocks[${i}]`));
  array(d.wires, 'wires').forEach((w, i) => wire(w, `wires[${i}]`));
  if (d.busGroups !== undefined) {
    const groups = record(d.busGroups, 'busGroups');
    for (const [id, g] of Object.entries(groups)) {
      const gp = `busGroups.${id}`;
      const group = record(g, gp);
      str(group, 'name', gp);
      num(group, 'rotation', gp, true);
      color(group, 'color', gp, true);
    }
  }
  // Older exports may omit the version; everything so far is format 1.0.
  if (d.version !== undefined && typeof d.version !== 'string') fail('version', 'a string', d.version);
  return { ...(d as unknown as DiagramData), version: (d.version as string | undefined) ?? '1.0' };
}

/** Parse JSON text into a validated diagram. */
export function parseDiagramJson(text: string): DiagramData {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new DiagramValidationError('not valid JSON');
  }
  return parseDiagram(raw);
}

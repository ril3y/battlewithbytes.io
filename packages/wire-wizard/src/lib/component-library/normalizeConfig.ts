/**
 * Coerce component config to its metadata schema before a generator sees it.
 *
 * Config comes from diagram JSON (localStorage, imported files, embed links),
 * and generators trust it: counts drive loops (`numberOfFuses: 1e9` would hang
 * the tab before any output exists) and values are interpolated into markup.
 * Each schema field is brought into range here; keys the schema does not
 * declare are passed through untouched (generators read some optional
 * styling keys that are not exposed in the form).
 */

import type { ConfigField } from './types';
import { isSafeColor } from '../core/safeColor';

export { isSafeColor };

/** Upper bound for array fields that do not declare maxItems. */
const DEFAULT_MAX_ITEMS = 64;
/** Upper bound for free-text fields. */
const MAX_STRING_LENGTH = 200;


/** Most items an array field may hold; the editor form uses the same limit. */
export function maxArrayItems(field: ConfigField): number {
  return field.maxItems ?? DEFAULT_MAX_ITEMS;
}

function normalizeNumber(field: ConfigField, value: unknown): number {
  const fallback = typeof field.default === 'number' ? field.default : 0;
  const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  if (!Number.isFinite(n)) return fallback;
  let out = n;
  if (field.min !== undefined) out = Math.max(field.min, out);
  if (field.max !== undefined) out = Math.min(field.max, out);
  // Integer-stepped fields (counts) must stay integers: loops use them.
  if (field.step !== undefined && Number.isInteger(field.step) && Number.isInteger(fallback)) {
    out = Math.round(out);
  }
  return out;
}

function normalizeValue(field: ConfigField, value: unknown): unknown {
  switch (field.type) {
    case 'number':
      return normalizeNumber(field, value);
    case 'boolean':
      if (typeof value === 'boolean') return value;
      if (value === 'true') return true;
      if (value === 'false') return false;
      return field.default;
    case 'select': {
      // Forms may hand back a numeric option as a string; return the option's own value.
      const match = field.options?.find((o) => String(o.value) === String(value));
      return match ? match.value : field.default;
    }
    case 'color':
      return isSafeColor(value) ? value.trim() : field.default;
    case 'string':
      return typeof value === 'string' ? value.slice(0, MAX_STRING_LENGTH) : field.default;
    case 'array': {
      if (!Array.isArray(value)) return field.default;
      const limited = value.slice(0, maxArrayItems(field));
      return field.items ? limited.map((item) => normalizeValue(field.items!, item)) : limited;
    }
    default:
      return value;
  }
}

/**
 * Return a copy of `config` in which every field declared in `schema` holds a
 * value of the declared type within its declared bounds. Missing schema
 * fields are left missing so generators apply their own defaults.
 */
export function normalizeConfig(
  schema: Record<string, ConfigField>,
  config: Record<string, unknown> | undefined,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...(config ?? {}) };
  for (const [key, field] of Object.entries(schema)) {
    if (out[key] === undefined) continue;
    out[key] = normalizeValue(field, out[key]);
  }
  return out;
}

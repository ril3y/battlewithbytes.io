/**
 * Wire Wizard File Operations
 * Handles save/load to localStorage and JSON import/export
 */

import { DiagramData } from '../core/types';
import { parseDiagramJson } from '../core/validateDiagram';

export const DEFAULT_STORAGE_KEY = 'wire-wizard-diagram';

/**
 * Minimal typings for the parts of the File System Access API we use.
 * `showSaveFilePicker` is not in TypeScript's DOM lib, so we declare only the
 * surface this module actually touches rather than pulling in a polyfill types
 * package.
 */
interface SaveFilePickerOptions {
  suggestedName?: string;
  types?: Array<{ description: string; accept: Record<string, string[]> }>;
}

interface WritableFileStreamLike {
  write(data: Blob): Promise<void>;
  close(): Promise<void>;
}

interface SaveFileHandleLike {
  createWritable(): Promise<WritableFileStreamLike>;
}

type WindowWithSaveFilePicker = Window & {
  showSaveFilePicker(options?: SaveFilePickerOptions): Promise<SaveFileHandleLike>;
};

/** Suffix of the key a rejected autosave is moved to, so autosave cannot overwrite it. */
export const REJECTED_STORAGE_SUFFIX = ':rejected';

export type StoredDiagramResult =
  /** Nothing stored, or persistence disabled. Safe to autosave. */
  | { status: 'empty' }
  | { status: 'loaded'; data: DiagramData }
  /**
   * Stored data failed validation. `preserved` says whether the original is
   * safe elsewhere (copied to `<key>:rejected`). If it is not, the caller must
   * not write to the key, or it destroys the only copy of the user's work.
   */
  | { status: 'rejected'; preserved: boolean; reason: string; backupKey?: string }
  /** localStorage cannot be read (disabled, private mode, sandboxed iframe). */
  | { status: 'unavailable'; reason: string };

/** How many recovery slots to try: `<key>:rejected`, `<key>:rejected:2`, ... */
const MAX_REJECTED_SLOTS = 20;

/**
 * Copy rejected data to a recovery slot without overwriting a different,
 * earlier recovery copy. Returns the key holding the copy, or null if none
 * could be written (all slots taken by other data, quota, no storage).
 */
function backUpRejected(storageKey: string, data: string): string | null {
  for (let i = 1; i <= MAX_REJECTED_SLOTS; i++) {
    const slot = storageKey + REJECTED_STORAGE_SUFFIX + (i === 1 ? '' : `:${i}`);
    try {
      const existing = window.localStorage.getItem(slot);
      if (existing === data) return slot; // already backed up
      if (existing !== null) continue; // someone else's recovery copy
      window.localStorage.setItem(slot, data);
      return window.localStorage.getItem(slot) === data ? slot : null;
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Read the diagram stored under `storageKey`. Pass `null` to disable.
 *
 * A stored diagram that fails validation is copied to `<storageKey>:rejected`
 * so the editor can start fresh without its autosave destroying the user's
 * work; the result reports whether that copy succeeded.
 */
export function readStoredDiagram(storageKey: string | null = DEFAULT_STORAGE_KEY): StoredDiagramResult {
  if (!storageKey || typeof window === 'undefined') return { status: 'empty' };
  let saved: string | null;
  try {
    // Merely touching window.localStorage throws in some browsers when storage is blocked.
    saved = window.localStorage.getItem(storageKey);
  } catch (e) {
    return { status: 'unavailable', reason: e instanceof Error ? e.message : String(e) };
  }
  if (!saved) return { status: 'empty' };
  try {
    return { status: 'loaded', data: parseDiagramJson(saved) };
  } catch (e) {
    const reason = e instanceof Error ? e.message : String(e);
    const backupKey = backUpRejected(storageKey, saved);
    const preserved = backupKey !== null;
    if (preserved) {
      console.error(`Saved diagram is invalid (${reason}); a copy was kept under "${backupKey}".`);
    } else {
      console.error(
        `Saved diagram is invalid (${reason}) and could not be backed up; ` +
          `autosave to "${storageKey}" is disabled so the original is not overwritten.`,
      );
    }
    return { status: 'rejected', preserved, reason, backupKey: backupKey ?? undefined };
  }
}

/**
 * Load diagram data from localStorage, or null when there is none or it is
 * invalid. Use readStoredDiagram when you need to know whether it is safe to
 * write back to the key.
 */
export function loadFromLocalStorage(storageKey: string | null = DEFAULT_STORAGE_KEY): DiagramData | null {
  const result = readStoredDiagram(storageKey);
  return result.status === 'loaded' ? result.data : null;
}

/**
 * Save diagram data to localStorage. Pass `null` for `storageKey` to disable.
 */
export type SaveResult = { ok: true } | { ok: false; reason: string };

/**
 * Save diagram data to localStorage. Pass `null` for `storageKey` to disable.
 * Never throws: quota and access errors are returned so the editor can warn.
 */
export function saveToLocalStorage(data: DiagramData, storageKey: string | null = DEFAULT_STORAGE_KEY): SaveResult {
  if (!storageKey || typeof window === 'undefined') return { ok: true };
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(data));
    return { ok: true };
  } catch (e) {
    const reason = e instanceof Error ? e.message : String(e);
    console.error('Autosave failed:', e);
    return { ok: false, reason };
  }
}

/**
 * Export diagram data to JSON file
 * Uses File System Access API (showSaveFilePicker) when available for "Save As" dialog
 * Falls back to direct download for unsupported browsers
 */
export async function exportToFile(data: DiagramData): Promise<void> {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });

  // Try to use the File System Access API for a proper "Save As" dialog
  if ('showSaveFilePicker' in window) {
    try {
      const handle = await (window as WindowWithSaveFilePicker).showSaveFilePicker({
        suggestedName: `wire-wizard-${new Date().toISOString().slice(0, 10)}.json`,
        types: [
          {
            description: 'JSON Files',
            accept: { 'application/json': ['.json'] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return;
    } catch (err) {
      // User cancelled the save dialog (browsers throw a DOMException, which
      // extends Error, with name 'AbortError').
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      // Fall through to legacy download if API fails
      console.warn('File System Access API failed, falling back to download:', err);
    }
  }

  // Fallback: direct download (Firefox, Safari, or if API fails)
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `wire-wizard-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Import diagram data from JSON file
 */
export function importFromFile(
  onSuccess: (data: DiagramData) => void,
  onError?: (error: string) => void
): void {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.onchange = (e: Event) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        let data: DiagramData;
        try {
          data = parseDiagramJson(event.target?.result as string);
        } catch (e) {
          const reason = e instanceof Error ? e.message : String(e);
          const errorMsg = `Failed to load file: ${reason}`;
          if (onError) {
            onError(errorMsg);
          } else {
            alert(errorMsg);
          }
          return;
        }
        onSuccess(data);
      };
      reader.readAsText(file);
    }
  };
  input.click();
}

/**
 * Clear all data (with confirmation)
 */
export function clearAllData(
  onConfirm: () => void,
  confirmMessage: string = 'Clear all blocks and wires? This cannot be undone.'
): void {
  if (confirm(confirmMessage)) {
    onConfirm();
  }
}

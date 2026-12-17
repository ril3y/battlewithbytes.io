/** True for a place where keys are text: a field, a select, editable content. */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return target.matches("input, textarea, select, [contenteditable]:not([contenteditable='false'])");
}

export interface ShortcutBlockedOptions {
  /**
   * Let the shortcut run while a field has focus. For keys that never type
   * anything, such as F5, or a save that must work inside an editor.
   */
  allowEditable?: boolean;
}

/**
 * Whether a page-wide keyboard shortcut should be left alone for this event.
 *
 * A listener on `window` or `document` still hears keys pressed inside a
 * modal dialog, so every such listener asks this first. It is blocked when
 * something already handled the key, when any dialog is open, and (unless
 * `allowEditable`) when the key was typed into a field.
 */
export function shortcutBlocked(
  event: KeyboardEvent,
  { allowEditable = false }: ShortcutBlockedOptions = {},
): boolean {
  if (event.defaultPrevented) return true;
  if (typeof document !== "undefined" && document.querySelector("dialog[open]")) {
    return true;
  }
  return !allowEditable && isEditableTarget(event.target);
}

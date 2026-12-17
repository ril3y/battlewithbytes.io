/**
 * The few rules inline `style` objects cannot express: the keyboard focus
 * ring and the modal backdrop. They are added to the page once, the first time
 * a primitive mounts, so the library needs no stylesheet import.
 */
import { theme } from '../theme';

const STYLE_ID = 'wire-wizard-primitives';

const CSS = `
[data-ww]:focus-visible {
  outline: 2px solid ${theme.accent};
  outline-offset: 1px;
}
[data-ww-modal]::backdrop {
  background: rgb(0 0 0 / 0.7);
}
`;

/** Add the shared rules to the document, once. Safe to call on the server. */
export function ensurePrimitiveStyles(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ID)) return;
  const el = document.createElement('style');
  el.id = STYLE_ID;
  el.textContent = CSS;
  document.head.appendChild(el);
}

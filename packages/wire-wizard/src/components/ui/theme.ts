/**
 * The colours and metrics the editor chrome is drawn with.
 *
 * Each value reads a theme variable when the host page defines one (the
 * battlewithbytes.io apps do, through `@battlewithbytes/ui/theme.css`) and
 * falls back to the same value, so the editor matches its host and still looks
 * right on a page that defines none.
 */
export const theme = {
  ground: 'var(--color-ground, #0a0a0a)',
  surface: 'var(--color-surface, oklch(0.185 0.006 165))',
  surface2: 'var(--color-surface-2, oklch(0.225 0.008 165))',
  surface3: 'var(--color-surface-3, oklch(0.275 0.01 165))',
  line: 'var(--color-line, oklch(0.31 0.01 165))',
  lineStrong: 'var(--color-line-strong, oklch(0.42 0.012 165))',
  /** The edge of a control you type into or pick from. */
  lineControl: 'var(--color-line-control, oklch(0.56 0.012 165))',
  ink: 'var(--color-ink, #ededed)',
  inkMuted: 'var(--color-ink-muted, oklch(0.74 0.01 165))',
  inkFaint: 'var(--color-ink-faint, oklch(0.62 0.01 165))',
  accent: 'var(--color-accent, #00ff9d)',
  accentHover: 'var(--color-accent-hover, #5cffc0)',
  /** Text on an accent fill. */
  onAccent: 'var(--color-on-accent, #03130c)',
  info: 'var(--color-info, #4aa8ff)',
  violet: 'var(--color-violet, #c084fc)',
  warn: 'var(--color-warn, #ffb224)',
  danger: 'var(--color-danger, #ff6b6b)',
  radiusControl: 'var(--radius-control, 0.375rem)',
  radiusPanel: 'var(--radius-panel, 0.5rem)',
  fontSans:
    "var(--font-sans, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif)",
  fontMono:
    "var(--font-mono, ui-monospace, 'SFMono-Regular', 'Roboto Mono', Menlo, monospace)",
} as const;

/** `color` at `percent` opacity, for tinted hover fills and soft borders. */
export function tint(color: string, percent: number): string {
  return `color-mix(in oklab, ${color} ${percent}%, transparent)`;
}

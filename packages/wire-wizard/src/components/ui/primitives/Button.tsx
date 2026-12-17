import React from 'react';
import { theme, tint } from '../theme';
import { useInteractive } from './useHover';

export type ButtonVariant = 'primary' | 'outline' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md';

type Look = { rest: React.CSSProperties; hover: React.CSSProperties };

/** Border, text and fill for each variant, at rest and hovered. */
const VARIANTS: Record<ButtonVariant, Look> = {
  primary: {
    rest: { borderColor: 'transparent', color: theme.onAccent, background: theme.accent },
    hover: { borderColor: 'transparent', color: theme.onAccent, background: theme.accentHover },
  },
  outline: {
    rest: { borderColor: tint(theme.accent, 60), color: theme.accent, background: 'transparent' },
    hover: { borderColor: theme.accent, color: theme.accent, background: tint(theme.accent, 10) },
  },
  secondary: {
    rest: { borderColor: theme.lineStrong, color: theme.ink, background: theme.surface2 },
    hover: { borderColor: theme.inkFaint, color: theme.ink, background: theme.surface3 },
  },
  ghost: {
    rest: { borderColor: 'transparent', color: theme.inkMuted, background: 'transparent' },
    hover: { borderColor: 'transparent', color: theme.ink, background: theme.surface2 },
  },
  danger: {
    rest: { borderColor: tint(theme.danger, 50), color: theme.danger, background: 'transparent' },
    hover: { borderColor: theme.danger, color: theme.danger, background: tint(theme.danger, 10) },
  },
};

/** A toggle that is on. */
const PRESSED: React.CSSProperties = {
  borderColor: tint(theme.accent, 60),
  color: theme.accent,
  background: tint(theme.accent, 15),
};

// Same metrics as the small and medium buttons in @battlewithbytes/ui.
const SIZES: Record<ButtonSize, { height: number; padding: string; fontSize: number; gap: number }> = {
  sm: { height: 28, padding: '0 10px', fontSize: 12, gap: 6 },
  md: { height: 36, padding: '0 14px', fontSize: 14, gap: 8 },
};

export interface ButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'style'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Square, for an icon with no text. Needs an `aria-label`. */
  iconOnly?: boolean;
  /** Layout tweaks only (margin, flex, width). Colours come from `variant`. */
  style?: React.CSSProperties;
}

/**
 * The editor's button. Mirrors the shared small and medium buttons of
 * `@battlewithbytes/ui`: same height, radius, mono type and colours.
 */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'secondary',
    size = 'sm',
    iconOnly = false,
    type = 'button',
    disabled,
    style,
    children,
    ...rest
  },
  ref,
) {
  const { hovered, handlers } = useInteractive<HTMLButtonElement>(rest);
  const look = VARIANTS[variant];
  const metrics = SIZES[size];
  const pressed = rest['aria-pressed'] === true || rest['aria-pressed'] === 'true';

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      // Marks the button as already styled, so a host's own rules for bare
      // <button> elements leave it alone. `data-ww` carries the focus ring.
      data-ui="button"
      data-ww=""
      {...rest}
      {...handlers}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        gap: metrics.gap,
        boxSizing: 'border-box',
        height: metrics.height,
        minWidth: metrics.height,
        padding: iconOnly ? 0 : metrics.padding,
        border: '1px solid',
        borderRadius: theme.radiusControl,
        fontFamily: theme.fontMono,
        fontSize: metrics.fontSize,
        fontWeight: 500,
        lineHeight: 1,
        whiteSpace: 'nowrap',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.45 : 1,
        transition: 'background-color 0.15s, border-color 0.15s, color 0.15s',
        ...(hovered && !disabled ? look.hover : look.rest),
        ...(pressed ? PRESSED : null),
        ...style,
      }}
    >
      {children}
    </button>
  );
});

export interface IconButtonProps extends Omit<ButtonProps, 'iconOnly' | 'aria-label'> {
  /** What the button does. Read by screen readers and shown on hover. */
  label: string;
}

/** A square button holding only an icon. The label is required. */
export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, variant = 'ghost', title, ...rest },
  ref,
) {
  return (
    <Button
      ref={ref}
      iconOnly
      variant={variant}
      aria-label={label}
      title={title ?? label}
      {...rest}
    />
  );
});

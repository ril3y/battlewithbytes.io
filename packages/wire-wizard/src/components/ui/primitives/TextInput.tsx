import React from 'react';
import { theme } from '../theme';
import { useInteractive } from './useHover';

export type ControlSize = 'sm' | 'md';

const SIZES: Record<ControlSize, { height: number; padding: string; fontSize: number }> = {
  sm: { height: 28, padding: '0 8px', fontSize: 12 },
  md: { height: 36, padding: '0 12px', fontSize: 14 },
};

/** The box shared by inputs and selects: same edge, fill, hover and focus. */
export function controlStyle(
  size: ControlSize,
  state: { hovered: boolean; focused: boolean; invalid?: boolean; disabled?: boolean },
): React.CSSProperties {
  const metrics = SIZES[size];
  let borderColor: string = theme.lineControl;
  if (state.invalid) borderColor = theme.danger;
  else if (state.focused) borderColor = theme.accent;
  else if (state.hovered && !state.disabled) borderColor = theme.inkMuted;
  return {
    boxSizing: 'border-box',
    width: '100%',
    height: metrics.height,
    padding: metrics.padding,
    border: `1px solid ${borderColor}`,
    borderRadius: theme.radiusControl,
    background: theme.surface2,
    color: theme.ink,
    fontFamily: theme.fontMono,
    fontSize: metrics.fontSize,
    outline: 'none',
    boxShadow: state.focused ? `0 0 0 1px ${state.invalid ? theme.danger : theme.accent}` : 'none',
    opacity: state.disabled ? 0.45 : 1,
    cursor: state.disabled ? 'not-allowed' : undefined,
    transition: 'border-color 0.15s',
  };
}

export interface TextInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'style'> {
  controlSize?: ControlSize;
  /** Layout tweaks only (width, flex, margin, text alignment). */
  style?: React.CSSProperties;
}

/**
 * A text, number, colour or range input in the shared control look. Colour and
 * range inputs keep their native widget and only take the sizing and focus ring.
 */
export const TextInput = React.forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  { controlSize = 'md', style, disabled, type = 'text', ...rest },
  ref,
) {
  const { hovered, focused, handlers } = useInteractive<HTMLInputElement>(rest);
  const invalid = rest['aria-invalid'] === true || rest['aria-invalid'] === 'true';
  const box = controlStyle(controlSize, { hovered, focused, invalid, disabled });

  let kind: React.CSSProperties = {};
  if (type === 'color') {
    kind = { padding: 2, width: SIZES[controlSize].height + 8, background: theme.surface2, cursor: 'pointer' };
  } else if (type === 'range') {
    kind = {
      padding: 0,
      border: 'none',
      background: 'transparent',
      boxShadow: 'none',
      accentColor: theme.accent,
      cursor: 'pointer',
    };
  }

  return (
    <input
      ref={ref}
      type={type}
      disabled={disabled}
      data-ui="input"
      data-ww=""
      {...rest}
      {...handlers}
      style={{ ...box, ...kind, ...style }}
    />
  );
});

export interface TextAreaProps
  extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'style'> {
  controlSize?: ControlSize;
  style?: React.CSSProperties;
}

/** A multi-line text box in the shared control look. */
export const TextArea = React.forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea(
  { controlSize = 'md', style, disabled, ...rest },
  ref,
) {
  const { hovered, focused, handlers } = useInteractive<HTMLTextAreaElement>(rest);
  const invalid = rest['aria-invalid'] === true || rest['aria-invalid'] === 'true';
  return (
    <textarea
      ref={ref}
      disabled={disabled}
      data-ui="textarea"
      data-ww=""
      {...rest}
      {...handlers}
      style={{
        ...controlStyle(controlSize, { hovered, focused, invalid, disabled }),
        height: 'auto',
        minHeight: 80,
        padding: controlSize === 'sm' ? '6px 8px' : '8px 12px',
        lineHeight: 1.5,
        resize: 'vertical',
        ...style,
      }}
    />
  );
});

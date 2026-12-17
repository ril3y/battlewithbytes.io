import React from 'react';
import { theme } from '../theme';
import { ensurePrimitiveStyles } from './styles';

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'style'> {
  /** Text beside the box. Clicking it toggles the box. */
  label: React.ReactNode;
  /** Layout tweaks for the wrapping label. */
  style?: React.CSSProperties;
}

/** A checkbox with its label, in the shared look. */
export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, style, disabled, ...rest },
  ref,
) {
  React.useEffect(ensurePrimitiveStyles, []);
  return (
    <label
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.45 : 1,
        userSelect: 'none',
        fontFamily: theme.fontMono,
        fontSize: 12,
        color: theme.ink,
        ...style,
      }}
    >
      <input
        ref={ref}
        type="checkbox"
        disabled={disabled}
        data-ui="checkbox"
        data-ww=""
        {...rest}
        style={{
          width: 16,
          height: 16,
          margin: 0,
          flexShrink: 0,
          accentColor: theme.accent,
          cursor: 'inherit',
        }}
      />
      <span>{label}</span>
    </label>
  );
});

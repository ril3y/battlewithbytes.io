import React from 'react';
import { theme } from '../theme';
import { ChevronDownIcon } from './icons';
import { controlStyle, type ControlSize } from './TextInput';
import { useInteractive } from './useHover';

export interface SelectInputProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size' | 'style'> {
  controlSize?: ControlSize;
  /** Layout tweaks for the box (width, flex, margin). */
  style?: React.CSSProperties;
}

/** The native select in the shared control look, with one chevron. */
export const SelectInput = React.forwardRef<HTMLSelectElement, SelectInputProps>(function SelectInput(
  { controlSize = 'md', style, disabled, children, ...rest },
  ref,
) {
  const { hovered, focused, handlers } = useInteractive<HTMLSelectElement>(rest);
  const invalid = rest['aria-invalid'] === true || rest['aria-invalid'] === 'true';
  const { width, flex, margin, flexShrink, minWidth, maxWidth, ...selectStyle } = style ?? {};
  return (
    <span
      style={{
        position: 'relative',
        display: 'inline-flex',
        width: width ?? '100%',
        flex,
        margin,
        flexShrink,
        minWidth,
        maxWidth,
      }}
    >
      <select
        ref={ref}
        disabled={disabled}
        data-ui="select"
        data-ww=""
        {...rest}
        {...handlers}
        style={{
          ...controlStyle(controlSize, { hovered, focused, invalid, disabled }),
          appearance: 'none',
          WebkitAppearance: 'none',
          paddingRight: controlSize === 'sm' ? 26 : 34,
          cursor: disabled ? 'not-allowed' : 'pointer',
          ...selectStyle,
        }}
      >
        {children}
      </select>
      <ChevronDownIcon
        size={controlSize === 'sm' ? 14 : 16}
        style={{
          position: 'absolute',
          top: '50%',
          right: controlSize === 'sm' ? 6 : 10,
          transform: 'translateY(-50%)',
          pointerEvents: 'none',
          color: theme.inkFaint,
        }}
      />
    </span>
  );
});

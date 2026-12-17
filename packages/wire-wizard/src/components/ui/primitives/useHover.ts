import React, { useEffect, useState } from 'react';
import { ensurePrimitiveStyles } from './styles';

interface Handlers<E extends HTMLElement> {
  onMouseEnter?: React.MouseEventHandler<E>;
  onMouseLeave?: React.MouseEventHandler<E>;
  onFocus?: React.FocusEventHandler<E>;
  onBlur?: React.FocusEventHandler<E>;
}

/**
 * Hover and focus state for a primitive, with the caller's own handlers kept,
 * plus the one-time style setup.
 */
export function useInteractive<E extends HTMLElement>(own: Handlers<E> = {}) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  useEffect(ensurePrimitiveStyles, []);
  return {
    hovered,
    focused,
    handlers: {
      onMouseEnter: (e: React.MouseEvent<E>) => {
        setHovered(true);
        own.onMouseEnter?.(e);
      },
      onMouseLeave: (e: React.MouseEvent<E>) => {
        setHovered(false);
        own.onMouseLeave?.(e);
      },
      onFocus: (e: React.FocusEvent<E>) => {
        setFocused(true);
        own.onFocus?.(e);
      },
      onBlur: (e: React.FocusEvent<E>) => {
        setFocused(false);
        own.onBlur?.(e);
      },
    },
  };
}

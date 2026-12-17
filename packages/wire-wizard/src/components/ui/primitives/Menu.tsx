import React from 'react';
import { theme, tint } from '../theme';
import { useInteractive } from './useHover';

const ITEMS = '[role="menuitem"]:not(:disabled)';

export interface MenuProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'style'> {
  /** Position and stacking only. */
  style?: React.CSSProperties;
}

/**
 * The list of actions in a context menu. It supplies the look and the arrow
 * keys; the caller decides where it goes and when it closes.
 */
export function Menu({ style, onKeyDown, ...rest }: MenuProps) {
  return (
    <div
      role="menu"
      data-ui="menu"
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented) return;
        // Arrow keys in a field inside the menu (a select, say) are the field's.
        const from = event.target as HTMLElement;
        if (from !== event.currentTarget && from.getAttribute('role') !== 'menuitem') return;
        const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(ITEMS));
        if (items.length === 0) return;
        const at = items.indexOf(document.activeElement as HTMLElement);
        let next: number;
        if (event.key === 'ArrowDown') next = (at + 1) % items.length;
        else if (event.key === 'ArrowUp') next = (at <= 0 ? items.length : at) - 1;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = items.length - 1;
        else return;
        event.preventDefault();
        items[next].focus();
      }}
      {...rest}
      style={{
        minWidth: 176,
        padding: '4px 0',
        border: `1px solid ${theme.lineStrong}`,
        borderRadius: theme.radiusPanel,
        background: theme.surface,
        boxShadow: '0 12px 32px -8px rgb(0 0 0 / 0.8)',
        ...style,
      }}
    />
  );
}

export interface MenuItemProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'style'> {
  /** An icon before the label. */
  icon?: React.ReactNode;
  /** danger: the action destroys or discards something. */
  tone?: 'default' | 'danger';
}

/** One action in a Menu. */
export function MenuItem({ icon, tone = 'default', disabled, children, ...rest }: MenuItemProps) {
  const { hovered, focused, handlers } = useInteractive<HTMLButtonElement>(rest);
  const danger = tone === 'danger';
  const lit = (hovered || focused) && !disabled;
  const base = danger ? theme.danger : theme.ink;
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      data-ui="menu-item"
      {...rest}
      {...handlers}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        width: '100%',
        height: 32,
        padding: '0 12px',
        border: 'none',
        outline: 'none',
        background: lit ? (danger ? tint(theme.danger, 10) : theme.surface2) : 'transparent',
        color: base,
        fontFamily: theme.fontMono,
        fontSize: 12,
        textAlign: 'left',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.45 : 1,
        transition: 'background-color 0.1s',
      }}
    >
      {icon}
      <span style={{ minWidth: 0, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {children}
      </span>
    </button>
  );
}

/** A line between groups of items in a Menu. */
export function MenuSeparator() {
  return <div role="separator" style={{ height: 1, margin: '4px 0', background: theme.line }} />;
}

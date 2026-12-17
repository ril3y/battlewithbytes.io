import * as React from "react";
import { cx } from "../cx";

const ITEMS =
  ':is([role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]):not(:disabled)';

export interface MenuProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * Called on Escape. Give focus back to whatever opened the menu and close
   * it.
   */
  onClose?: () => void;
  /** Focus the first item when the menu appears, for a menu opened by key. */
  focusFirst?: boolean;
}

/**
 * The list of actions in a context menu or drop-down. It supplies the look
 * and the arrow keys; the app decides where it goes and when it closes.
 */
export function Menu({
  className,
  onKeyDown,
  onClose,
  focusFirst = false,
  ...rest
}: MenuProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (focusFirst) ref.current?.querySelector<HTMLElement>(ITEMS)?.focus();
  }, [focusFirst]);

  return (
    <div
      ref={ref}
      role="menu"
      data-ui="menu"
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented) return;
        if (event.key === "Escape" && onClose) {
          event.preventDefault();
          event.stopPropagation();
          onClose();
          return;
        }
        // Arrow keys belong to a select or field that sits inside the menu.
        const from = event.target as HTMLElement;
        if (from !== event.currentTarget && !from.matches(ITEMS)) return;
        const items = Array.from(
          event.currentTarget.querySelectorAll<HTMLElement>(ITEMS),
        );
        if (items.length === 0) return;
        const at = items.indexOf(document.activeElement as HTMLElement);
        let next: number;
        if (event.key === "ArrowDown") next = (at + 1) % items.length;
        else if (event.key === "ArrowUp")
          next = (at <= 0 ? items.length : at) - 1;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = items.length - 1;
        else return;
        event.preventDefault();
        items[next].focus();
      }}
      className={cx(
        "min-w-44 rounded-panel border border-line-strong bg-surface py-1 shadow-[0_12px_32px_-8px_rgb(0_0_0/0.8)]",
        className,
      )}
      {...rest}
    />
  );
}

export interface MenuItemProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** An icon before the label. */
  icon?: React.ReactNode;
  /** The keyboard shortcut, shown at the right. */
  shortcut?: string;
  /** danger: the action destroys or discards something. */
  tone?: "default" | "danger";
}

/** One action in a Menu. */
export function MenuItem({
  icon,
  shortcut,
  tone = "default",
  className,
  children,
  ...rest
}: MenuItemProps) {
  return (
    <button
      type="button"
      role="menuitem"
      data-ui="menu-item"
      className={cx(
        "flex h-8 w-full cursor-pointer items-center gap-2.5 px-3 text-left font-mono text-xs transition-colors duration-100",
        "disabled:cursor-not-allowed disabled:opacity-45 [&_svg]:size-3.5 [&_svg]:shrink-0",
        tone === "danger"
          ? "text-danger enabled:hover:bg-danger/10 focus-visible:bg-danger/10"
          : "text-ink enabled:hover:bg-surface-2 focus-visible:bg-surface-2",
        "focus-visible:outline-none",
        className,
      )}
      {...rest}
    >
      {icon}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {shortcut ? (
        <span className="shrink-0 text-[11px] text-ink-faint">{shortcut}</span>
      ) : null}
    </button>
  );
}

/** A line between groups of items in a Menu. */
export function MenuSeparator() {
  return <div role="separator" className="my-1 h-px bg-line" />;
}

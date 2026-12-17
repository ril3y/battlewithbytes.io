"use client";

import * as React from "react";
import { cx } from "../cx";

export type TooltipPosition = "top" | "bottom" | "left" | "right";

const GAP = 6;
const EDGE = 4;

/** Where the bubble goes, in viewport pixels, kept on screen. */
function place(
  anchor: DOMRect,
  tip: DOMRect,
  position: TooltipPosition,
): { left: number; top: number } {
  const fits = {
    top: anchor.top - tip.height - GAP >= EDGE,
    bottom: anchor.bottom + tip.height + GAP <= window.innerHeight - EDGE,
    left: anchor.left - tip.width - GAP >= EDGE,
    right: anchor.right + tip.width + GAP <= window.innerWidth - EDGE,
  };
  const opposite = { top: "bottom", bottom: "top", left: "right", right: "left" } as const;
  let side: TooltipPosition = position;
  if (!fits[side]) {
    if (fits[opposite[side]]) side = opposite[side];
    else if (side === "left" || side === "right") side = fits.top ? "top" : "bottom";
  }

  let left: number;
  let top: number;
  if (side === "top" || side === "bottom") {
    left = anchor.left + anchor.width / 2 - tip.width / 2;
    top = side === "top" ? anchor.top - tip.height - GAP : anchor.bottom + GAP;
  } else {
    top = anchor.top + anchor.height / 2 - tip.height / 2;
    left = side === "left" ? anchor.left - tip.width - GAP : anchor.right + GAP;
  }
  const clamp = (value: number, max: number) =>
    Math.max(EDGE, Math.min(value, Math.max(EDGE, max)));
  return {
    left: clamp(left, window.innerWidth - tip.width - EDGE),
    top: clamp(top, window.innerHeight - tip.height - EDGE),
  };
}

export interface TooltipProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "children"> {
  /** What the tooltip says. With no text the child is rendered as it is. */
  text?: React.ReactNode;
  /** The side it prefers. It moves to another side to stay on screen. */
  position?: TooltipPosition;
  /** Make the wrapper a block, for a full-width control. */
  block?: boolean;
  /** Milliseconds the pointer rests before the tooltip shows. */
  delay?: number;
  /** Classes for the tooltip bubble. */
  className?: string;
  /**
   * The one element the tooltip describes. It should be, or pass its props
   * to, a single focusable element.
   */
  children: React.ReactElement<React.HTMLAttributes<HTMLElement>>;
}

/** Joins id lists, dropping repeats and empties. */
function ids(...lists: Array<string | false | undefined>): string | undefined {
  const all = lists.flatMap((list) => (list ? list.split(/\s+/) : []));
  return Array.from(new Set(all.filter(Boolean))).join(" ") || undefined;
}

/**
 * A short description shown when its child is hovered or focused.
 *
 * While it shows, the child is linked to the text with `aria-describedby`.
 * The bubble is only in the page while it shows, so its text is never found
 * twice, and it is placed against the viewport, so a scrolling or clipping
 * parent cannot cut it off. Typing, scrolling or Escape puts it away.
 *
 * Props other than its own are passed to the child without replacing what
 * the child already sets, which lets a `Field` label a control through a
 * `Tooltip` around it.
 */
export function Tooltip({
  text,
  position = "top",
  block = false,
  delay = 400,
  className,
  children,
  ...rest
}: TooltipProps) {
  const id = React.useId();
  const [open, setOpen] = React.useState(false);
  const [at, setAt] = React.useState<{ left: number; top: number } | null>(null);
  const anchorRef = React.useRef<HTMLSpanElement>(null);
  const tipRef = React.useRef<HTMLSpanElement>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  const show = (ms: number) => {
    cancel();
    timer.current = setTimeout(() => setOpen(true), ms);
  };
  const hide = React.useCallback(() => {
    cancel();
    setOpen(false);
    setAt(null);
  }, []);
  React.useEffect(() => cancel, []);

  React.useLayoutEffect(() => {
    if (!open || !anchorRef.current || !tipRef.current) return;
    setAt(
      place(
        anchorRef.current.getBoundingClientRect(),
        tipRef.current.getBoundingClientRect(),
        position,
      ),
    );
    // The position is worked out once, so anything that moves the child
    // puts the tooltip away rather than leaving it behind.
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, [open, position, text, hide]);

  const child = React.Children.only(children);
  // Passed-on props never erase what the child sets itself.
  const passed = Object.fromEntries(
    Object.entries(rest).filter(([, value]) => value !== undefined),
  );
  const describedBy = ids(
    child.props["aria-describedby"],
    rest["aria-describedby"],
    Boolean(text) && open && id,
  );
  const control = React.cloneElement(child, {
    ...passed,
    "aria-describedby": describedBy,
  });
  if (!text) return control;

  return (
    <span
      ref={anchorRef}
      data-ui="tooltip-anchor"
      className={cx(block ? "block" : "inline-flex")}
      onMouseEnter={() => show(delay)}
      onMouseLeave={hide}
      onFocus={() => show(0)}
      onBlur={hide}
      onKeyDown={(e) => {
        if (e.key === "Escape" || e.key.length === 1) hide();
      }}
    >
      {control}
      {open ? (
        <span
          ref={tipRef}
          role="tooltip"
          id={id}
          style={{
            left: at?.left ?? 0,
            top: at?.top ?? 0,
            visibility: at ? "visible" : "hidden",
          }}
          className={cx(
            "pointer-events-none fixed z-50 w-max max-w-64 rounded-control border border-line-strong bg-surface-3 px-2 py-1.5",
            "text-left font-sans text-xs font-normal normal-case leading-snug tracking-normal text-ink",
            "shadow-[0_8px_24px_-8px_rgb(0_0_0/0.7)]",
            className,
          )}
        >
          {text}
        </span>
      ) : null}
    </span>
  );
}

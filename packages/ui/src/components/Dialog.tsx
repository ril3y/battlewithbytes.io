"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cx } from "../cx";
import { IconButton } from "./Button";

export type DialogSize = "sm" | "md" | "lg" | "xl" | "full";

const SIZE: Record<DialogSize, string> = {
  sm: "w-[min(92vw,26rem)]",
  md: "w-[min(92vw,34rem)]",
  lg: "w-[min(94vw,48rem)]",
  xl: "w-[min(96vw,68rem)]",
  full: "h-[92vh] w-[96vw]",
};

export interface DialogProps {
  /** Whether the dialog is showing. */
  open: boolean;
  /** Called when the user asks to close: Escape, the backdrop, or the X. */
  onClose: () => void;
  /** Names the dialog. Shown in its header and read by screen readers. */
  title: React.ReactNode;
  /** One line under the title. */
  description?: React.ReactNode;
  size?: DialogSize;
  /**
   * Set false for progress and first-run flows the user must not skip:
   * Escape and the backdrop do nothing and there is no X.
   */
  dismissible?: boolean;
  /** Buttons, right-aligned along the bottom edge. */
  footer?: React.ReactNode;
  /** Extra controls in the header, before the X. */
  headerActions?: React.ReactNode;
  /** Remove the body padding, for content that draws its own edges. */
  flush?: boolean;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

/**
 * Shows `el` as a modal, after any Dialog that contains it.
 *
 * Effects run child first, so when a dialog and one nested inside it mount
 * open in the same render the inner one would be shown first and end up
 * underneath. A Dialog renders its children only while it is open, so a
 * containing dialog that is not shown yet is about to be: showing it here
 * first only fixes the order.
 */
function showModal(el: HTMLDialogElement) {
  const outer = el.parentElement?.closest<HTMLDialogElement>(
    'dialog[data-ui="dialog"]',
  );
  if (outer && !outer.open) showModal(outer);
  // Test environments without showModal still get an open dialog.
  if (typeof el.showModal === "function") el.showModal();
  else el.setAttribute("open", "");
}

/**
 * Moves focus to the control marked `data-autofocus`, if this dialog has one.
 *
 * React's `autoFocus` runs while the dialog is still closed, so it does
 * nothing here, and the browser would otherwise focus the X in the header.
 */
function focusInitial(el: HTMLDialogElement) {
  const marked = Array.from(
    el.querySelectorAll<HTMLElement>("[data-autofocus]"),
  ).find((node) => node.closest("dialog") === el);
  marked?.focus();
}

/**
 * The one modal dialog every app uses. It is the browser's own <dialog>, so
 * focus is held inside, Escape closes it, the page behind cannot be reached,
 * focus returns to where it was, and it is never clipped by a scrolling
 * parent. Put `data-autofocus` on the control that should have focus when it
 * opens; without one the browser picks the first control.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  size = "md",
  dismissible = true,
  footer,
  headerActions,
  flush = false,
  className,
  bodyClassName,
  children,
}: DialogProps) {
  const ref = React.useRef<HTMLDialogElement>(null);
  const pressedBackdrop = React.useRef(false);
  const titleId = React.useId();
  const descriptionId = React.useId();

  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      showModal(el);
      focusInitial(el);
    } else if (!open && el.open) {
      if (typeof el.close === "function") el.close();
      else el.removeAttribute("open");
    }
  }, [open]);

  // Closing on unmount lets the browser hand focus back to the opener.
  React.useLayoutEffect(() => {
    const el = ref.current;
    return () => {
      if (!el?.open || typeof el.close !== "function") return;
      // When a whole tree goes at once React cleans up the outer dialog
      // first. Close any dialog still open inside this one before it, deepest
      // first, so focus unwinds through them back to the original opener.
      const inner = Array.from(
        el.querySelectorAll<HTMLDialogElement>('dialog[data-ui="dialog"]'),
      ).reverse();
      for (const dialog of inner) if (dialog.open) dialog.close();
      el.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      data-ui="dialog"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        // React bubbles this through the component tree, so a dialog opened
        // from inside this one would otherwise close both on one Escape.
        if (event.target !== event.currentTarget) return;
        // Escape: the browser would close it; the caller owns the state.
        event.preventDefault();
        if (dismissible) onClose();
      }}
      onMouseDown={(event) => {
        pressedBackdrop.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        const onBackdrop =
          event.target === event.currentTarget && pressedBackdrop.current;
        pressedBackdrop.current = false;
        if (onBackdrop && dismissible) onClose();
      }}
      className={cx(
        "m-auto max-h-[88vh] max-w-none flex-col overflow-hidden rounded-panel border border-line-strong bg-surface p-0 text-ink",
        "shadow-[0_24px_64px_-16px_rgb(0_0_0/0.8)] backdrop:bg-black/70 open:flex",
        "transition-[opacity,translate] duration-200 ease-out-quick starting:open:translate-y-2 starting:open:opacity-0",
        SIZE[size],
        className,
      )}
    >
      {open ? (
        <>
          <header className="flex shrink-0 flex-wrap items-start justify-end gap-x-3 gap-y-2 border-b border-line px-5 py-3.5">
            <div className="min-w-[min(100%,12rem)] flex-1">
              <h2
                id={titleId}
                className="font-mono text-sm font-semibold tracking-wide text-ink"
              >
                {title}
              </h2>
              {description ? (
                <p id={descriptionId} className="mt-1 text-sm text-ink-muted">
                  {description}
                </p>
              ) : null}
            </div>
            {headerActions}
            {dismissible ? (
              <IconButton
                label="Close"
                size="sm"
                onClick={onClose}
                className="-mr-1.5 -mt-0.5"
              >
                <X aria-hidden="true" />
              </IconButton>
            ) : null}
          </header>
          <div
            className={cx(
              "min-h-0 flex-1 overflow-y-auto",
              !flush && "px-5 py-4",
              bodyClassName,
            )}
          >
            {children}
          </div>
          {footer ? (
            <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3">
              {footer}
            </footer>
          ) : null}
        </>
      ) : null}
    </dialog>
  );
}

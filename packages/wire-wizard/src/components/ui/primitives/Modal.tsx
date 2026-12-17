import React, { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { theme } from '../theme';
import { IconButton } from './Button';
import { XIcon } from './icons';
import { ensurePrimitiveStyles } from './styles';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

const WIDTH: Record<ModalSize, React.CSSProperties> = {
  sm: { width: 'min(92vw, 26rem)' },
  md: { width: 'min(92vw, 34rem)' },
  lg: { width: 'min(94vw, 48rem)' },
  xl: { width: 'min(96vw, 68rem)' },
  full: { width: '96vw', height: '92vh' },
};

export interface ModalProps {
  /** Whether the dialog is showing. */
  open: boolean;
  /** Called when the user asks to close: Escape, the backdrop, or the X. */
  onClose: () => void;
  /** Names the dialog. Shown in its header and read by screen readers. */
  title: React.ReactNode;
  /** One line under the title. */
  description?: React.ReactNode;
  size?: ModalSize;
  /**
   * Called on Escape instead of `onClose`, for a dialog whose Escape first
   * backs out of something smaller. The X and the backdrop still `onClose`.
   */
  onEscape?: () => void;
  /** Set false and Escape, the backdrop and the X do nothing. */
  dismissible?: boolean;
  /** Buttons, right-aligned along the bottom edge. */
  footer?: React.ReactNode;
  /** Extra controls in the header, before the X. */
  headerActions?: React.ReactNode;
  /** Remove the body padding, for content that draws its own edges. */
  flush?: boolean;
  /** Focused when the dialog opens, in place of the browser's choice. */
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  /** Replace the dialog's own margin-box height, e.g. for a tall picker. */
  height?: string;
  children: React.ReactNode;
}

/**
 * Shows `el` as a modal, after any Modal that contains it.
 *
 * Effects run child first, so when a modal and one nested inside it mount open
 * in the same render the inner one would be shown first and end up underneath.
 * A modal renders its children only while it is open, so a containing modal
 * that is not shown yet is about to be: showing it here first only fixes the
 * order.
 */
function showModal(el: HTMLDialogElement) {
  const outer = el.parentElement?.closest<HTMLDialogElement>('dialog[data-ww-modal]');
  if (outer && !outer.open) showModal(outer);
  // Test environments without showModal still get an open dialog.
  if (typeof el.showModal === 'function') el.showModal();
  else el.setAttribute('open', '');
}

/**
 * The editor's one modal. It is the browser's own `<dialog>`, so focus is held
 * inside, Escape closes it, the page behind cannot be reached, focus returns
 * to where it was, and it is never clipped by a scrolling parent.
 */
export function Modal({
  open,
  onClose,
  onEscape,
  title,
  description,
  size = 'md',
  dismissible = true,
  footer,
  headerActions,
  flush = false,
  initialFocusRef,
  height,
  children,
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const pressedBackdrop = useRef(false);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(ensurePrimitiveStyles, []);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      showModal(el);
      initialFocusRef?.current?.focus();
    } else if (!open && el.open) {
      if (typeof el.close === 'function') el.close();
      else el.removeAttribute('open');
    }
    // The focus target is read once, when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Closing on unmount lets the browser hand focus back to the opener.
  useLayoutEffect(() => {
    const el = ref.current;
    return () => {
      if (!el?.open || typeof el.close !== 'function') return;
      // When a whole tree goes at once React cleans up the outer dialog first.
      // Close any dialog still open inside this one before it, deepest first,
      // so focus unwinds through them back to the original opener.
      const inner = Array.from(el.querySelectorAll<HTMLDialogElement>('dialog[data-ww-modal]')).reverse();
      for (const dialog of inner) if (dialog.open) dialog.close();
      el.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      data-ui="dialog"
      data-ww-modal=""
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        // React bubbles this through the component tree, so a dialog opened
        // from inside this one would otherwise close both on one Escape.
        if (event.target !== event.currentTarget) return;
        // Escape: the browser would close it; the caller owns the state.
        event.preventDefault();
        if (dismissible) (onEscape ?? onClose)();
      }}
      onMouseDown={(event) => {
        pressedBackdrop.current = event.target === event.currentTarget;
        // The canvas behind must not see presses inside a dialog.
        event.stopPropagation();
      }}
      onClick={(event) => {
        const onBackdrop = event.target === event.currentTarget && pressedBackdrop.current;
        pressedBackdrop.current = false;
        event.stopPropagation();
        if (onBackdrop && dismissible) onClose();
      }}
      onWheel={(event) => event.stopPropagation()}
      style={{
        margin: 'auto',
        padding: 0,
        maxWidth: 'none',
        maxHeight: '88vh',
        overflow: 'hidden',
        boxSizing: 'border-box',
        border: `1px solid ${theme.lineStrong}`,
        borderRadius: theme.radiusPanel,
        background: theme.surface,
        color: theme.ink,
        fontFamily: theme.fontSans,
        boxShadow: '0 24px 64px -16px rgb(0 0 0 / 0.8)',
        ...WIDTH[size],
        ...(height ? { height } : null),
      }}
    >
      {open ? (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', maxHeight: '88vh' }}>
          <header
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 12,
              flexShrink: 0,
              padding: '12px 20px',
              borderBottom: `1px solid ${theme.line}`,
            }}
          >
            <div style={{ minWidth: 0, flex: 1 }}>
              <h2
                id={titleId}
                style={{
                  margin: 0,
                  fontFamily: theme.fontMono,
                  fontSize: 14,
                  fontWeight: 600,
                  letterSpacing: '0.025em',
                  color: theme.ink,
                }}
              >
                {title}
              </h2>
              {description ? (
                <p id={descriptionId} style={{ margin: '4px 0 0', fontSize: 13, color: theme.inkMuted }}>
                  {description}
                </p>
              ) : null}
            </div>
            {headerActions}
            {dismissible ? (
              <IconButton label="Close" onClick={onClose} style={{ margin: '-2px -6px 0 0' }}>
                <XIcon size={16} />
              </IconButton>
            ) : null}
          </header>
          <div
            style={{
              minHeight: 0,
              flex: 1,
              overflowY: 'auto',
              padding: flush ? 0 : '16px 20px',
              display: flush ? 'flex' : 'block',
              flexDirection: 'column',
            }}
          >
            {children}
          </div>
          {footer ? (
            <footer
              style={{
                display: 'flex',
                flexShrink: 0,
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 8,
                padding: '12px 20px',
                borderTop: `1px solid ${theme.line}`,
              }}
            >
              {footer}
            </footer>
          ) : null}
        </div>
      ) : null}
    </dialog>
  );
}

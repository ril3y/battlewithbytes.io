import React from 'react';
import { theme } from './theme';
import { Button, IconButton, Modal, SettingsIcon, type ButtonProps } from './primitives';

/** The toolbar button: a small button, plus the id a host's tour can target. */
const HeaderButton: React.FC<
  Omit<ButtonProps, 'size'> & { tourId?: string }
> = ({ tourId, ...rest }) => (
  <Button size="sm" variant="ghost" data-wire-wizard-tour={tourId} {...rest} />
);

type Confirming = null | 'new' | 'clear';

const CONFIRM_COPY: Record<'new' | 'clear', { title: string; body: string; action: string }> = {
  new: {
    title: 'Create a new diagram?',
    body: 'Current work will be lost unless you exported it.',
    action: 'New diagram',
  },
  clear: {
    title: 'Clear all blocks and wires?',
    body: 'This cannot be undone.',
    action: 'Clear all',
  },
};

interface HeaderBarProps {
  onNew: () => void;
  onExport: () => void;
  onImport: () => void;
  onClear: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onOpenComponentLibrary?: () => void;
  onOpenComponentEditor?: () => void;
  onOpenSettings: () => void;
  /**
   * Show the Wire Wizard logo, name and back link at the left of the bar.
   * A host that draws its own title bar above the editor turns this off and
   * gets the toolbar alone.
   */
  branding?: boolean;
  /**
   * Optional "back" link shown with the branding. Host passes a route
   * appropriate for its app (e.g. `/tools` on battlewithbytes.io).
   */
  backLink?: { href: string; label: string };
}

const Divider: React.FC = () => (
  <span
    aria-hidden="true"
    style={{ width: 1, height: 20, flexShrink: 0, margin: '0 4px', background: theme.line }}
  />
);

export const HeaderBar: React.FC<HeaderBarProps> = ({
  onNew,
  onExport,
  onImport,
  onClear,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onOpenComponentLibrary,
  onOpenSettings,
  branding = true,
  backLink,
}) => {
  const [confirming, setConfirming] = React.useState<Confirming>(null);
  const cancelRef = React.useRef<HTMLButtonElement>(null);

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 4,
        flexShrink: 0,
        minHeight: 44,
        padding: '7px 12px',
        background: theme.surface,
        borderBottom: `1px solid ${theme.line}`,
        fontFamily: theme.fontMono,
      }}
    >
      {branding && (
        <>
          {backLink && (
            <>
              <a
                href={backLink.href}
                data-ui="link"
                style={{ fontSize: 12, color: theme.inkMuted, textDecoration: 'none' }}
              >
                ‹ {backLink.label}
              </a>
              <Divider />
            </>
          )}
          <img src="/wire_wizard.png" alt="" style={{ height: 28, width: 'auto', flexShrink: 0 }} />
          <h1
            style={{
              margin: '0 4px 0 6px',
              fontSize: 14,
              fontWeight: 600,
              letterSpacing: '0.025em',
              color: theme.ink,
              whiteSpace: 'nowrap',
            }}
          >
            Wire Wizard
          </h1>
          <Divider />
        </>
      )}

      {/* File */}
      <HeaderButton onClick={() => setConfirming('new')} tourId="new">
        New
      </HeaderButton>
      <HeaderButton onClick={onImport} tourId="import">
        Import
      </HeaderButton>
      <HeaderButton onClick={onExport} variant="outline" tourId="export">
        Export
      </HeaderButton>

      <Divider />

      {/* Edit */}
      <HeaderButton onClick={onUndo} disabled={!canUndo}>
        Undo
      </HeaderButton>
      <HeaderButton onClick={onRedo} disabled={!canRedo}>
        Redo
      </HeaderButton>
      <HeaderButton onClick={() => setConfirming('clear')} variant="danger">
        Clear
      </HeaderButton>

      {onOpenComponentLibrary && (
        <>
          <Divider />
          <HeaderButton onClick={onOpenComponentLibrary} variant="secondary" tourId="components">
            Components
          </HeaderButton>
        </>
      )}

      <div style={{ flex: 1 }} />

      <IconButton label="Display settings" onClick={onOpenSettings}>
        <SettingsIcon size={15} />
      </IconButton>

      {confirming && (
        <Modal
          open
          size="sm"
          title={CONFIRM_COPY[confirming].title}
          onClose={() => setConfirming(null)}
          initialFocusRef={cancelRef}
          footer={
            <>
              <Button ref={cancelRef} variant="secondary" onClick={() => setConfirming(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  const which = confirming;
                  setConfirming(null);
                  if (which === 'new') onNew();
                  else onClear();
                }}
              >
                {CONFIRM_COPY[confirming].action}
              </Button>
            </>
          }
        >
          <p style={{ margin: 0, fontSize: 13, color: theme.inkMuted }}>
            {CONFIRM_COPY[confirming].body}
          </p>
        </Modal>
      )}
    </div>
  );
};

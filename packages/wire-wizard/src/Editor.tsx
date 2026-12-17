'use client';

import React, { useEffect, useMemo } from 'react';
import {
  WireWizardProvider,
  useDiagram,
  useInteraction,
  useDisplay,
} from './lib/core/contexts';
import { HeaderBar } from './components/ui/HeaderBar';
import { Sidebar } from './components/ui/Sidebar';
import { DisplaySettingsModal } from './components/ui/DisplaySettingsModal';
import { CanvasArea } from './components/canvas/CanvasArea';
import {
  exportToFile,
  importFromFile,
  clearAllData,
} from './lib/persistence/fileOperations';
import type { DiagramData } from './lib/core/types';
import { parseDiagram, DiagramValidationError } from './lib/core/validateDiagram';
import { migrateBlockComponentType } from './lib/core/contexts/DiagramContext';

export interface WireWizardEditorProps {
  /** Diagram to load on first mount. After mount, the editor manages its own state. */
  initialDiagram?: Partial<DiagramData>;
  /**
   * localStorage key for autosave/autoload. `null` disables persistence.
   * Default: `'wire-wizard-diagram'`.
   */
  storageKey?: string | null;
  /** Fires whenever the diagram changes; useful for parent-driven autosave/upload. */
  onChange?: (diagram: DiagramData) => void;
  /** When true (default), the editor fills 100vw x 100vh. */
  fullScreen?: boolean;
  /**
   * Optional back-link rendered top-left in the editor header. Use to send
   * users back to the host app's tool index, e.g. `{ href: '/tools', label: 'Tools' }`.
   */
  backLink?: { href: string; label: string };
}

function WiringEditor({
  onChange,
  backLink,
}: {
  onChange?: (d: DiagramData) => void;
  backLink?: { href: string; label: string };
}) {
  const {
    blocks,
    wires,
    busGroups,
    setBlocks,
    setWires,
    setBusGroups,
    undo,
    redo,
    canUndo,
    canRedo,
    persistence,
    isLoaded,
  } = useDiagram();

  const {
    editingPoint,
    setEditingPoint,
    openBlockModal,
    openComponentPicker,
    openDisplaySettings,
    showDisplaySettings,
    closeDisplaySettings,
  } = useInteraction();

  const {
    showConnectionLabels,
    showNetNames,
    showBusNames,
    setShowConnectionLabels,
    setShowNetNames,
    setShowBusNames,
    sidebarOpen,
    setSidebarOpen,
  } = useDisplay();

  // Notify parent on changes (for parent-driven persistence layers). Not
  // before hydration: the pre-load state is the initial/default diagram, and a
  // parent saving it would clobber the user's stored work.
  useEffect(() => {
    if (onChange && isLoaded) onChange({ blocks, wires, busGroups, version: '1.0' });
  }, [blocks, wires, busGroups, onChange, isLoaded]);

  const saveToFile = () => {
    const snapshot: DiagramData = { blocks, wires, busGroups, version: '1.0' };
    // Only export what Import will accept back.
    try {
      parseDiagram(snapshot);
    } catch (e) {
      const reason = e instanceof DiagramValidationError ? e.message : String(e);
      alert(`Cannot export: the diagram has an invalid value (${reason}). Undo the last change or fix that field, then export.`);
      return;
    }
    exportToFile(snapshot);
  };

  const loadFromFile = () =>
    importFromFile((data) => {
      // Same migration the autosave path applies, so files exported by older
      // versions resolve their component types.
      setBlocks(data.blocks.map(migrateBlockComponentType));
      setWires(data.wires);
      // An imported file replaces the diagram, so stale bus groups go too.
      setBusGroups(data.busGroups ?? {});
    });

  const clearAll = () =>
    clearAllData(() => {
      setBlocks([]);
      setWires([]);
      setBusGroups({});
    });

  return (
    <div style={{ width: '100%', height: '100%', background: '#1a1a1a', display: 'flex', flexDirection: 'column' }}>
      <HeaderBar
        onNew={clearAll}
        onExport={saveToFile}
        onImport={loadFromFile}
        onClear={clearAll}
        onUndo={undo}
        onRedo={redo}
        canUndo={canUndo}
        canRedo={canRedo}
        onOpenComponentLibrary={openComponentPicker}
        onOpenComponentEditor={openBlockModal}
        onOpenSettings={openDisplaySettings}
        backLink={backLink}
      />

      {(persistence.state === 'blocked' || persistence.state === 'failing' || persistence.state === 'invalid') && (
        <div
          role="alert"
          style={{
            background: '#3a1d1d',
            borderBottom: '1px solid #ff6b6b',
            color: '#ffb4b4',
            fontFamily: 'monospace',
            fontSize: '12px',
            padding: '6px 12px',
          }}
        >
          {persistence.state === 'invalid'
            ? `Latest change not saved: ${persistence.reason}. Undo it or fix that field; your last valid version is still saved.`
            : `${persistence.state === 'blocked' ? 'Autosave is off' : 'Autosave failed'}: ${persistence.reason}. Use Export to save your work to a file.`}
        </div>
      )}

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          style={{
            position: 'absolute',
            left: sidebarOpen ? '350px' : '0',
            top: '90px',
            background: '#00ffa0',
            color: '#000',
            border: 'none',
            padding: '10px 8px',
            borderRadius: '0 5px 5px 0',
            cursor: 'pointer',
            fontWeight: 'bold',
            fontSize: '16px',
            zIndex: 1001,
            transition: 'left 0.3s',
          }}
        >
          {sidebarOpen ? '◀' : '▶'}
        </button>

        <Sidebar editingPoint={editingPoint} setEditingPoint={setEditingPoint} />

        <DisplaySettingsModal
          isOpen={showDisplaySettings}
          onClose={closeDisplaySettings}
          showConnectionLabels={showConnectionLabels}
          showNetNames={showNetNames}
          showBusNames={showBusNames}
          setShowConnectionLabels={setShowConnectionLabels}
          setShowNetNames={setShowNetNames}
          setShowBusNames={setShowBusNames}
        />

        <CanvasArea />
      </div>
    </div>
  );
}

export function WireWizardEditor({
  initialDiagram,
  storageKey = 'wire-wizard-diagram',
  onChange,
  fullScreen = true,
  backLink,
}: WireWizardEditorProps) {
  // initialDiagram may be partial; validate the parts that are present and
  // fall back to the editor defaults if they are malformed.
  const safeInitialDiagram = useMemo(() => {
    if (!initialDiagram) return undefined;
    try {
      parseDiagram({
        blocks: initialDiagram.blocks ?? [],
        wires: initialDiagram.wires ?? [],
        busGroups: initialDiagram.busGroups,
        version: initialDiagram.version,
      });
      return initialDiagram;
    } catch (e) {
      console.error('WireWizardEditor: ignoring invalid initialDiagram:', e);
      return undefined;
    }
  }, [initialDiagram]);

  const wrapperStyle: React.CSSProperties = fullScreen
    ? { width: '100vw', height: '100vh', position: 'relative' }
    : { width: '100%', height: '100%', position: 'relative' };

  return (
    <div className="wire-wizard-root" style={wrapperStyle}>
      {/* Keyed so switching storageKey remounts: the provider reads and writes
          only the key it was mounted with. */}
      <WireWizardProvider key={storageKey ?? '\u0000no-storage'} initialData={safeInitialDiagram} storageKey={storageKey}>
        <WiringEditor onChange={onChange} backLink={backLink} />
      </WireWizardProvider>
    </div>
  );
}

export default WireWizardEditor;

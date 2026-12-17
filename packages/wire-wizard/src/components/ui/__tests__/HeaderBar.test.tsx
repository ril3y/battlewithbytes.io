import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { HeaderBar } from '../HeaderBar';

function setup(props: Partial<React.ComponentProps<typeof HeaderBar>> = {}) {
  const handlers = {
    onNew: jest.fn(),
    onExport: jest.fn(),
    onImport: jest.fn(),
    onClear: jest.fn(),
    onUndo: jest.fn(),
    onRedo: jest.fn(),
    onOpenSettings: jest.fn(),
    onOpenComponentLibrary: jest.fn(),
  };
  render(<HeaderBar {...handlers} canUndo canRedo {...props} />);
  return handlers;
}

describe('HeaderBar', () => {
  it('keeps the tour ids the host targets', () => {
    setup();
    for (const [name, id] of [['New', 'new'], ['Import', 'import'], ['Export', 'export'], ['Components', 'components']]) {
      expect(screen.getByRole('button', { name }).getAttribute('data-wire-wizard-tour')).toBe(id);
    }
  });

  it('asks before New, starting on Cancel, and does nothing if cancelled', () => {
    const h = setup();
    fireEvent.click(screen.getByRole('button', { name: 'New' }));
    const dialog = screen.getByRole('dialog', { name: /new diagram/i });
    expect(document.activeElement).toBe(within(dialog).getByRole('button', { name: 'Cancel' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(h.onNew).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('runs New once confirmed', () => {
    const h = setup();
    fireEvent.click(screen.getByRole('button', { name: 'New' }));
    fireEvent.click(screen.getByRole('button', { name: 'New diagram' }));
    expect(h.onNew).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('asks before Clear and runs it only when confirmed', () => {
    const h = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(h.onClear).not.toHaveBeenCalled();
    const dialog = screen.getByRole('dialog', { name: /clear all/i });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Clear all' }));
    expect(h.onClear).toHaveBeenCalledTimes(1);
  });

  it('closes the confirmation on Escape without acting', () => {
    const h = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(h.onClear).not.toHaveBeenCalled();
  });

  it('hides the branding when asked and shows the back link when given', () => {
    const { unmount } = render(
      <HeaderBar
        onNew={jest.fn()} onExport={jest.fn()} onImport={jest.fn()} onClear={jest.fn()}
        onUndo={jest.fn()} onRedo={jest.fn()} canUndo={false} canRedo={false} onOpenSettings={jest.fn()}
        backLink={{ href: '/tools', label: 'Tools' }}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Wire Wizard' })).toBeTruthy();
    expect(screen.getByText(/Tools/).closest('a')!.getAttribute('href')).toBe('/tools');
    unmount();
    render(
      <HeaderBar
        branding={false}
        onNew={jest.fn()} onExport={jest.fn()} onImport={jest.fn()} onClear={jest.fn()}
        onUndo={jest.fn()} onRedo={jest.fn()} canUndo={false} canRedo={false} onOpenSettings={jest.fn()}
      />,
    );
    expect(screen.queryByRole('heading', { name: 'Wire Wizard' })).toBeNull();
  });

  it('disables Undo and Redo when there is nothing to do', () => {
    setup({ canUndo: false, canRedo: false });
    expect((screen.getByRole('button', { name: 'Undo' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Redo' }) as HTMLButtonElement).disabled).toBe(true);
  });
});

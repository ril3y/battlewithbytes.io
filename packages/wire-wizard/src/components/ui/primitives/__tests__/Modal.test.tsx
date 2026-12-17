import React, { useRef } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Modal } from '../Modal';

describe('Modal', () => {
  it('renders nothing but a closed dialog while not open', () => {
    const { container } = render(
      <Modal open={false} onClose={jest.fn()} title="Hello">
        body
      </Modal>,
    );
    const dialog = container.querySelector('dialog')!;
    expect(dialog.hasAttribute('open')).toBe(false);
    expect(screen.queryByText('body')).toBeNull();
  });

  it('opens the dialog and names it by its title', () => {
    render(
      <Modal open onClose={jest.fn()} title="Display settings">
        body
      </Modal>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Display settings' });
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(screen.getByText('body')).toBeTruthy();
  });

  it('uses showModal when the browser has it', () => {
    const showModal = jest.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    const original = HTMLDialogElement.prototype.showModal;
    HTMLDialogElement.prototype.showModal = showModal;
    try {
      render(
        <Modal open onClose={jest.fn()} title="t">
          x
        </Modal>,
      );
      expect(showModal).toHaveBeenCalledTimes(1);
    } finally {
      HTMLDialogElement.prototype.showModal = original;
    }
  });

  it('asks to close on Escape (the dialog cancel event) and keeps the browser from closing it', () => {
    const onClose = jest.fn();
    render(
      <Modal open onClose={onClose} title="t">
        x
      </Modal>,
    );
    const dialog = screen.getByRole('dialog');
    const notPrevented = fireEvent(dialog, new Event('cancel', { bubbles: false, cancelable: true }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(notPrevented).toBe(false);
  });

  it('ignores Escape, the backdrop and has no X when not dismissible', () => {
    const onClose = jest.fn();
    render(
      <Modal open onClose={onClose} title="t" dismissible={false}>
        x
      </Modal>,
    );
    const dialog = screen.getByRole('dialog');
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    fireEvent.mouseDown(dialog);
    fireEvent.click(dialog);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
  });

  it('closes on a press and release on the backdrop, not on a click inside', () => {
    const onClose = jest.fn();
    render(
      <Modal open onClose={onClose} title="t">
        <button type="button">inside</button>
      </Modal>,
    );
    const dialog = screen.getByRole('dialog');
    const inside = screen.getByRole('button', { name: 'inside' });
    fireEvent.mouseDown(inside);
    fireEvent.click(inside);
    expect(onClose).not.toHaveBeenCalled();

    // A drag that starts inside and ends on the backdrop does not close it.
    fireEvent.mouseDown(inside);
    fireEvent.click(dialog);
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.mouseDown(dialog);
    fireEvent.click(dialog);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes from the X button', () => {
    const onClose = jest.fn();
    render(
      <Modal open onClose={onClose} title="t">
        x
      </Modal>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows the footer and description', () => {
    render(
      <Modal open onClose={jest.fn()} title="t" description="More" footer={<button type="button">Go</button>}>
        x
      </Modal>,
    );
    expect(screen.getByText('More')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Go' })).toBeTruthy();
    expect(screen.getByRole('dialog').getAttribute('aria-describedby')).toBeTruthy();
  });

  it('focuses the requested element when it opens', () => {
    function Harness() {
      const ref = useRef<HTMLButtonElement>(null);
      return (
        <Modal open onClose={jest.fn()} title="t" initialFocusRef={ref}>
          <button type="button">first</button>
          <button type="button" ref={ref}>
            wanted
          </button>
        </Modal>
      );
    }
    render(<Harness />);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'wanted' }));
  });

  it('closes only the inner dialog when Escape is pressed inside a nested one', () => {
    const outerClose = jest.fn();
    const innerClose = jest.fn();
    render(
      <Modal open onClose={outerClose} title="outer">
        <Modal open onClose={innerClose} title="inner">
          x
        </Modal>
      </Modal>,
    );
    const inner = screen.getByRole('dialog', { name: 'inner' });
    fireEvent(inner, new Event('cancel', { bubbles: false, cancelable: true }));
    expect(innerClose).toHaveBeenCalledTimes(1);
    expect(outerClose).not.toHaveBeenCalled();
  });

  it('does not let presses and wheel inside reach the canvas behind it', () => {
    const behind = jest.fn();
    render(
      <div onMouseDown={behind} onClick={behind} onWheel={behind}>
        <Modal open onClose={jest.fn()} title="t">
          <span>inside</span>
        </Modal>
      </div>,
    );
    const inside = screen.getByText('inside');
    fireEvent.mouseDown(inside);
    fireEvent.click(inside);
    fireEvent.wheel(inside);
    expect(behind).not.toHaveBeenCalled();
  });

  it('closes the dialog when open turns false', () => {
    const { rerender } = render(
      <Modal open onClose={jest.fn()} title="t">
        x
      </Modal>,
    );
    expect(screen.getByRole('dialog').hasAttribute('open')).toBe(true);
    rerender(
      <Modal open={false} onClose={jest.fn()} title="t">
        x
      </Modal>,
    );
    expect(document.querySelector('dialog')!.hasAttribute('open')).toBe(false);
  });

  it('sends Escape to onEscape when given, while the X and backdrop still close', () => {
    const onClose = jest.fn();
    const onEscape = jest.fn();
    render(
      <Modal open onClose={onClose} onEscape={onEscape} title="t">
        x
      </Modal>,
    );
    const dialog = screen.getByRole('dialog');
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    expect(onEscape).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.mouseDown(dialog);
    fireEvent.click(dialog);
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import {
  Button,
  IconButton,
  TextInput,
  SelectInput,
  Checkbox,
  Field,
  Menu,
  MenuItem,
  XIcon,
} from '..';

describe('Button', () => {
  it('is a type=button button that calls onClick', () => {
    const onClick = jest.fn();
    render(<Button onClick={onClick}>Go</Button>);
    const button = screen.getByRole('button', { name: 'Go' });
    expect(button.getAttribute('type')).toBe('button');
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not click while disabled', () => {
    const onClick = jest.fn();
    render(
      <Button disabled onClick={onClick}>
        Go
      </Button>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('keeps data-* attributes, such as the host tour ids, and the caller handlers', () => {
    const onMouseEnter = jest.fn();
    render(
      <Button data-wire-wizard-tour="export" onMouseEnter={onMouseEnter}>
        Export
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Export' });
    expect(button.getAttribute('data-wire-wizard-tour')).toBe('export');
    expect(button.getAttribute('data-ui')).toBe('button');
    fireEvent.mouseEnter(button);
    expect(onMouseEnter).toHaveBeenCalledTimes(1);
  });

  it('dims while disabled', () => {
    render(
      <Button disabled>Off</Button>,
    );
    expect(screen.getByRole('button', { name: 'Off' }).style.opacity).toBe('0.45');
  });

  it('sizes sm at 28px and md at 36px', () => {
    render(
      <>
        <Button size="sm">small</Button>
        <Button size="md">medium</Button>
      </>,
    );
    expect(screen.getByRole('button', { name: 'small' }).style.height).toBe('28px');
    expect(screen.getByRole('button', { name: 'medium' }).style.height).toBe('36px');
  });

  it('IconButton carries its label as the accessible name and tooltip', () => {
    render(
      <IconButton label="Close">
        <XIcon />
      </IconButton>,
    );
    const button = screen.getByRole('button', { name: 'Close' });
    expect(button.getAttribute('title')).toBe('Close');
    expect(button.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('fields', () => {
  it('Field ties its label to the control', () => {
    render(
      <Field label="Bus name">
        <TextInput defaultValue="CAN" />
      </Field>,
    );
    expect((screen.getByLabelText('Bus name') as HTMLInputElement).value).toBe('CAN');
  });

  it('TextInput marks itself invalid and forwards onChange', () => {
    const onChange = jest.fn();
    render(<TextInput aria-label="n" aria-invalid onChange={onChange} />);
    const input = screen.getByLabelText('n');
    fireEvent.change(input, { target: { value: 'x' } });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });

  it('SelectInput is a combobox with its options', () => {
    const onChange = jest.fn();
    render(
      <SelectInput aria-label="Shape" value="a" onChange={onChange}>
        <option value="a">A</option>
        <option value="b">B</option>
      </SelectInput>,
    );
    fireEvent.change(screen.getByRole('combobox', { name: 'Shape' }), { target: { value: 'b' } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('Checkbox toggles from its label', () => {
    const onChange = jest.fn();
    render(<Checkbox label="Lock position" checked={false} onChange={onChange} />);
    fireEvent.click(screen.getByLabelText('Lock position'));
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

describe('Menu', () => {
  function setup() {
    render(
      <Menu aria-label="Actions">
        <MenuItem>One</MenuItem>
        <MenuItem disabled>Two</MenuItem>
        <MenuItem tone="danger">Three</MenuItem>
      </Menu>,
    );
    return screen.getAllByRole('menuitem');
  }

  it('moves focus with the arrow keys, skipping disabled items and wrapping', () => {
    const items = setup();
    const menu = screen.getByRole('menu');
    act(() => items[0].focus());
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(items[2]);
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(menu, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(items[2]);
    fireEvent.keyDown(menu, { key: 'Home' });
    expect(document.activeElement).toBe(items[0]);
    fireEvent.keyDown(menu, { key: 'End' });
    expect(document.activeElement).toBe(items[2]);
  });
});

describe('Menu with a field inside', () => {
  it('leaves arrow keys and Home/End to a focused select', () => {
    render(
      <Menu aria-label="Actions">
        <MenuItem>One</MenuItem>
        <SelectInput aria-label="Net" defaultValue="a">
          <option value="a">A</option>
        </SelectInput>
        <MenuItem>Two</MenuItem>
      </Menu>,
    );
    const select = screen.getByRole('combobox', { name: 'Net' });
    act(() => select.focus());
    for (const key of ['ArrowDown', 'ArrowUp', 'Home', 'End']) {
      const notPrevented = fireEvent.keyDown(select, { key });
      expect(notPrevented).toBe(true);
      expect(document.activeElement).toBe(select);
    }
  });
});

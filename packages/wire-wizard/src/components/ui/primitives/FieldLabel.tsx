import React from 'react';
import { theme } from '../theme';

export interface FieldLabelProps
  extends Omit<React.LabelHTMLAttributes<HTMLLabelElement>, 'style'> {
  /** A unit or qualifier beside the label, for example "hex". */
  aside?: React.ReactNode;
  style?: React.CSSProperties;
}

/** The small caption above a control. Pass `htmlFor` to tie it to the control. */
export function FieldLabel({ aside, style, children, ...rest }: FieldLabelProps) {
  return (
    <label
      {...rest}
      style={{
        display: 'flex',
        alignItems: 'baseline',
        gap: 8,
        marginBottom: 6,
        fontFamily: theme.fontMono,
        fontSize: 12,
        fontWeight: 500,
        color: theme.inkMuted,
        ...style,
      }}
    >
      {children}
      {aside ? <span style={{ fontWeight: 400, color: theme.inkFaint }}>{aside}</span> : null}
    </label>
  );
}

interface FieldControlProps {
  id?: string;
}

export interface FieldProps {
  label: React.ReactNode;
  aside?: React.ReactNode;
  /** Layout tweaks for the wrapper (flex, margin). */
  style?: React.CSSProperties;
  /** One control: a TextInput, SelectInput or TextArea. */
  children: React.ReactElement<FieldControlProps>;
}

/** A label tied to its control, with the shared spacing between them. */
export function Field({ label, aside, style, children }: FieldProps) {
  const autoId = React.useId();
  const controlId = children.props.id ?? autoId;
  return (
    <div style={style}>
      <FieldLabel htmlFor={controlId} aside={aside}>
        {label}
      </FieldLabel>
      {React.cloneElement(children, { id: controlId })}
    </div>
  );
}

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cx } from "../cx";
import { Tooltip } from "./Tooltip";

export type ControlSize = "sm" | "md";

const CONTROL =
  "w-full rounded-control border border-line-control bg-surface-2 font-mono text-ink " +
  "placeholder:text-ink-faint transition-colors duration-150 " +
  "hover:border-ink-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent " +
  "disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-line-control " +
  "aria-invalid:border-danger aria-invalid:focus:ring-danger";

const CONTROL_SIZE: Record<ControlSize, string> = {
  sm: "h-7 px-2 text-xs",
  md: "h-9 px-3 text-sm",
};

/** The input look as a class string, for controls built elsewhere. */
export function controlClasses(size: ControlSize = "md"): string {
  return cx(CONTROL, CONTROL_SIZE[size]);
}

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  controlSize?: ControlSize;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  function Input({ controlSize = "md", className, ...rest }, ref) {
    return (
      <input
        ref={ref}
        data-ui="input"
        className={cx(controlClasses(controlSize), className)}
        {...rest}
      />
    );
  },
);

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  controlSize?: ControlSize;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea({ controlSize = "md", className, ...rest }, ref) {
    return (
      <textarea
        ref={ref}
        data-ui="textarea"
        className={cx(
          CONTROL,
          controlSize === "sm" ? "px-2 py-1.5 text-xs" : "px-3 py-2 text-sm",
          "min-h-20 leading-relaxed",
          className,
        )}
        {...rest}
      />
    );
  },
);

export interface SelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "size"> {
  controlSize?: ControlSize;
  /** Class for the wrapper, which sets the width. */
  wrapperClassName?: string;
}

/** The native select, with the shared look and one chevron. */
export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  function Select(
    { controlSize = "md", className, wrapperClassName, children, ...rest },
    ref,
  ) {
    return (
      <span className={cx("relative inline-flex w-full", wrapperClassName)}>
        <select
          ref={ref}
          data-ui="select"
          className={cx(
            controlClasses(controlSize),
            "cursor-pointer appearance-none",
            controlSize === "sm" ? "pr-7" : "pr-9",
            className,
          )}
          {...rest}
        >
          {children}
        </select>
        <ChevronDown
          aria-hidden="true"
          className={cx(
            "pointer-events-none absolute top-1/2 -translate-y-1/2 text-ink-faint",
            controlSize === "sm" ? "right-1.5 size-3.5" : "right-2.5 size-4",
          )}
        />
      </span>
    );
  },
);

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  /** Text beside the box. Clicking it toggles the box. */
  label: React.ReactNode;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  function Checkbox({ label, className, disabled, ...rest }, ref) {
    return (
      <label
        className={cx(
          "inline-flex cursor-pointer select-none items-center gap-2 text-sm text-ink",
          disabled && "cursor-not-allowed opacity-45",
          className,
        )}
      >
        <input
          ref={ref}
          type="checkbox"
          data-ui="checkbox"
          disabled={disabled}
          className="size-4 shrink-0 cursor-[inherit] rounded-[3px] accent-accent"
          {...rest}
        />
        <span>{label}</span>
      </label>
    );
  },
);

/** What Field sets on the control it wraps. */
interface FieldControlProps {
  children?: React.ReactNode;
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: React.AriaAttributes["aria-invalid"];
}

export interface FieldProps {
  /** What the control is for. */
  label: React.ReactNode;
  /** Help shown under the control. */
  hint?: React.ReactNode;
  /** Replaces the hint, in the danger colour, when the value is wrong. */
  error?: React.ReactNode;
  /** A unit or qualifier beside the label, for example "hex". */
  aside?: React.ReactNode;
  className?: string;
  /** One control: an Input, Select or Textarea. (A Checkbox has its own label.) */
  children: React.ReactElement<FieldControlProps>;
}

/**
 * A label, its control, and the line of help or error under it.
 *
 * The label names the control and stays the same whatever the hint or error
 * says; those are attached as its description, and an error also marks the
 * control invalid.
 */
export function Field({
  label,
  hint,
  error,
  aside,
  className,
  children,
}: FieldProps) {
  const fieldId = React.useId();
  // A Tooltip between the Field and its control passes these on, so what the
  // control sets itself is read through it and kept.
  const inner =
    children.type === Tooltip &&
    React.isValidElement<FieldControlProps>(children.props.children)
      ? children.props.children.props
      : undefined;
  const controlId = children.props.id ?? inner?.id ?? `${fieldId}-control`;
  const message = error || hint;
  const messageId = message ? `${fieldId}-message` : undefined;
  const describedBy =
    [children.props["aria-describedby"], messageId].filter(Boolean).join(" ") ||
    undefined;
  const invalid = error
    ? true
    : (children.props["aria-invalid"] ?? inner?.["aria-invalid"]);

  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <label
        htmlFor={controlId}
        className="flex items-baseline gap-2 text-xs font-medium text-ink-muted"
      >
        {label}
        {aside ? (
          <span className="font-normal text-ink-faint">{aside}</span>
        ) : null}
      </label>
      {React.cloneElement(children, {
        id: controlId,
        "aria-describedby": describedBy,
        "aria-invalid": invalid,
      })}
      {error ? (
        <span id={messageId} role="alert" className="text-xs text-danger">
          {error}
        </span>
      ) : hint ? (
        <span id={messageId} className="text-xs text-ink-faint">
          {hint}
        </span>
      ) : null}
    </div>
  );
}

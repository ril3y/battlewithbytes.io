import * as React from "react";
import { cx } from "../cx";

export type ButtonVariant =
  | "primary"
  | "outline"
  | "secondary"
  | "ghost"
  | "danger";
export type ButtonSize = "xs" | "sm" | "md" | "lg";

/**
 * primary    the one main action of a view: accent fill
 * outline    a call to action that should not shout: accent outline
 * secondary  everything else: neutral fill
 * ghost      toolbar and inline actions: no chrome until hovered
 * danger     destroys or discards something
 */
const VARIANT: Record<ButtonVariant, string> = {
  primary:
    "border-transparent bg-accent text-on-accent hover:bg-accent-hover active:bg-accent",
  outline:
    "border-accent/60 bg-transparent text-accent hover:border-accent hover:bg-accent/10 active:bg-accent/20",
  secondary:
    "border-line-strong bg-surface-2 text-ink hover:bg-surface-3 hover:border-ink-faint active:bg-surface-2",
  ghost:
    "border-transparent bg-transparent text-ink-muted hover:bg-surface-2 hover:text-ink active:bg-surface-3",
  danger:
    "border-danger/50 bg-transparent text-danger hover:border-danger hover:bg-danger/10 active:bg-danger/20",
};

const SIZE: Record<ButtonSize, string> = {
  xs: "h-6 gap-1 px-2 text-[11px]",
  sm: "h-7 gap-1.5 px-2.5 text-xs",
  md: "h-9 gap-2 px-3.5 text-sm",
  lg: "h-11 gap-2 px-5 text-base",
};

const ICON_SIZE: Record<ButtonSize, string> = {
  xs: "size-6",
  sm: "size-7",
  md: "size-9",
  lg: "size-11",
};

const BASE =
  "inline-flex shrink-0 cursor-pointer select-none items-center justify-center whitespace-nowrap " +
  "rounded-control border font-mono font-medium leading-none " +
  "transition-colors duration-150 ease-out-quick " +
  "disabled:cursor-not-allowed disabled:opacity-45 aria-busy:cursor-progress " +
  // A toggle that is on (aria-pressed) or the chosen one of a set.
  "aria-pressed:border-accent/60 aria-pressed:bg-accent/15 aria-pressed:text-accent " +
  "[&_svg]:size-[1.15em] [&_svg]:shrink-0";

export interface ButtonStyle {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Square, for an icon with no text. */
  iconOnly?: boolean;
  /** Stretch to the container's width. */
  block?: boolean;
}

/**
 * The button look as a class string, for elements that are not a <button>:
 * a Next <Link>, an <a download>, a <label> wrapping a file input.
 */
export function buttonClasses({
  variant = "secondary",
  size = "md",
  iconOnly = false,
  block = false,
}: ButtonStyle = {}): string {
  return cx(
    BASE,
    VARIANT[variant],
    iconOnly ? cx(ICON_SIZE[size], "px-0") : SIZE[size],
    block && "w-full",
  );
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    ButtonStyle {
  /** Icon shown before the label. */
  icon?: React.ReactNode;
  /** Replaces the icon with a spinner and blocks clicks while work runs. */
  loading?: boolean;
}

function Spinner() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="animate-spin"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="3"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant,
      size,
      iconOnly,
      block,
      icon,
      loading = false,
      disabled,
      className,
      children,
      type = "button",
      ...rest
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        data-ui="button"
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        className={cx(
          buttonClasses({ variant, size, iconOnly, block }),
          className,
        )}
        {...rest}
      >
        {loading ? <Spinner /> : icon}
        {children}
      </button>
    );
  },
);

export interface IconButtonProps
  extends Omit<ButtonProps, "iconOnly" | "icon" | "children" | "aria-label"> {
  /** What the button does. Read by screen readers and shown on hover. */
  label: string;
  children: React.ReactNode;
}

/** A square button holding only an icon. The label is required. */
export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton({ label, variant = "ghost", title, ...rest }, ref) {
    return (
      <Button
        ref={ref}
        iconOnly
        variant={variant}
        aria-label={label}
        title={title ?? label}
        {...rest}
      />
    );
  },
);

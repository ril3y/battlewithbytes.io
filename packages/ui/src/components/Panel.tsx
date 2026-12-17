import * as React from "react";
import { cx } from "../cx";

export interface PanelProps extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  /** Names the panel, in its header. */
  title?: React.ReactNode;
  /** Controls at the right of the header. */
  actions?: React.ReactNode;
  /** Remove the body padding, for tables, terminals and canvases. */
  flush?: boolean;
  bodyClassName?: string;
}

/** A framed area with an optional header: the unit tool screens are built from. */
export function Panel({
  title,
  actions,
  flush = false,
  className,
  bodyClassName,
  children,
  ...rest
}: PanelProps) {
  return (
    <section
      data-ui="panel"
      className={cx(
        "flex min-h-0 flex-col rounded-panel border border-line bg-surface",
        className,
      )}
      {...rest}
    >
      {title || actions ? (
        <header className="flex min-h-10 shrink-0 items-center gap-2 border-b border-line px-3">
          {title ? (
            <h2 className="truncate font-mono text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {title}
            </h2>
          ) : null}
          {actions ? (
            <div className="ml-auto flex items-center gap-1">{actions}</div>
          ) : null}
        </header>
      ) : null}
      <div className={cx("min-h-0 flex-1", !flush && "p-4", bodyClassName)}>
        {children}
      </div>
    </section>
  );
}

export type BadgeTone = "neutral" | "accent" | "info" | "warn" | "danger" | "violet";

const BADGE_TONE: Record<BadgeTone, string> = {
  neutral: "border-line-strong text-ink-muted",
  accent: "border-accent/40 bg-accent/10 text-accent",
  info: "border-info/40 bg-info/10 text-info",
  warn: "border-warn/40 bg-warn/10 text-warn",
  danger: "border-danger/40 bg-danger/10 text-danger",
  violet: "border-violet/40 bg-violet/10 text-violet",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

/** A short state or category label. */
export function Badge({ tone = "neutral", className, ...rest }: BadgeProps) {
  return (
    <span
      data-ui="badge"
      className={cx(
        "inline-flex h-5 items-center gap-1 whitespace-nowrap rounded-[4px] border px-1.5 font-mono text-[11px] font-medium leading-none",
        BADGE_TONE[tone],
        className,
      )}
      {...rest}
    />
  );
}

/** A key the user presses. */
export function Kbd({ className, ...rest }: React.HTMLAttributes<HTMLElement>) {
  return (
    <kbd
      className={cx(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-[4px] border border-line-strong bg-surface-2 px-1 font-mono text-[11px] text-ink-muted",
        className,
      )}
      {...rest}
    />
  );
}

export interface PageTitleProps {
  children: React.ReactNode;
  /** The paragraph under the title. */
  lead?: React.ReactNode;
  className?: string;
}

/** The site's page heading: the title set between accent angle brackets. */
export function PageTitle({ children, lead, className }: PageTitleProps) {
  return (
    <div className={cx("mb-10", className)}>
      <h1 className="glow-text text-balance font-mono text-3xl font-bold text-ink md:text-4xl">
        <span aria-hidden="true" className="text-accent">
          &lt;{" "}
        </span>
        {children}
        <span aria-hidden="true" className="text-accent">
          {" "}
          /&gt;
        </span>
      </h1>
      {lead ? (
        <p className="mt-4 max-w-[65ch] text-lg text-ink-muted">{lead}</p>
      ) : null}
    </div>
  );
}

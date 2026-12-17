import * as React from "react";
import { cx } from "../cx";
import { siteHref } from "../version";
import { VersionTag } from "./VersionTag";

export interface AppFooterProps {
  /** The tool's own status items, left-aligned. */
  children?: React.ReactNode;
  /** Small controls that belong with the status: a view toggle, auto-scroll. */
  actions?: React.ReactNode;
  /** Hide the link back to the site (the site itself does not need it). */
  hideSiteLink?: boolean;
  className?: string;
}

/**
 * The bottom bar of every tool: the tool's status on the left, the release
 * version and the way home on the right.
 */
export function AppFooter({
  children,
  actions,
  hideSiteLink = false,
  className,
}: AppFooterProps) {
  return (
    <footer
      data-ui="app-footer"
      className={cx(
        // Wraps instead of clipping: at narrow widths or high zoom the status
        // takes a second line, and nothing in it is hidden.
        "flex min-h-8 shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-t border-line bg-surface px-3 py-1 font-mono text-xs text-ink-muted",
        className,
      )}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
        {children}
      </div>
      <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-x-3 gap-y-1">
        {actions}
        {actions ? <span aria-hidden="true" className="h-4 w-px bg-line" /> : null}
        <VersionTag className="max-w-[18ch] truncate sm:max-w-none" />
        {hideSiteLink ? null : (
          <a
            data-ui="link"
            href={siteHref("/")}
            className="hidden text-ink-muted no-underline transition-colors duration-150 hover:text-accent sm:inline"
          >
            battlewithbytes.io
          </a>
        )}
      </div>
    </footer>
  );
}

export interface StatusItemProps {
  /** What the value describes, for example "GDB". */
  label?: string;
  /** Colours the dot: ok (accent), warn, danger, info, or idle (no colour). */
  tone?: "ok" | "warn" | "danger" | "info" | "idle";
  children: React.ReactNode;
  className?: string;
}

const TONE_DOT: Record<NonNullable<StatusItemProps["tone"]>, string> = {
  ok: "bg-accent",
  warn: "bg-warn",
  danger: "bg-danger",
  info: "bg-info",
  idle: "bg-ink-faint",
};

/** One labelled value in the footer, with an optional state dot. */
export function StatusItem({ label, tone, children, className }: StatusItemProps) {
  return (
    <span className={cx("inline-flex min-w-0 items-center gap-1.5", className)}>
      {tone ? (
        <span
          aria-hidden="true"
          className={cx("size-1.5 shrink-0 rounded-full", TONE_DOT[tone])}
        />
      ) : null}
      {label ? <span className="shrink-0 text-ink-faint">{label}</span> : null}
      <span
        className="tabular max-w-[40ch] truncate text-ink"
        title={typeof children === "string" ? children : undefined}
      >
        {children}
      </span>
    </span>
  );
}

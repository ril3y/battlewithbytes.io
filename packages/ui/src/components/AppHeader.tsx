import * as React from "react";
import { ChevronLeft } from "lucide-react";
import { cx } from "../cx";
import { siteHref } from "../version";

export interface AppHeaderProps {
  /** The tool's name, for example "BattleMagic". */
  name: React.ReactNode;
  /** One short line saying what the tool is. Hidden on narrow screens. */
  tagline?: string;
  /** URL of the tool's logo. Drawn 28px high; decorative, the name carries the meaning. */
  logoSrc?: string;
  /**
   * Where the back link goes. Defaults to the site's tools page. Pass null
   * for no back link, for a tool embedded in another page.
   */
  backHref?: string | null;
  /** Label of the back link. */
  backLabel?: string;
  /**
   * The name is the page's <h1> by default. Pass "p" on a page that has its
   * own main heading, so there is still only one.
   */
  nameAs?: "h1" | "p";
  /** Actions, right-aligned. */
  children?: React.ReactNode;
  className?: string;
}

/**
 * The top bar of every tool: the way back to the site, the tool's identity,
 * then the tool's own actions. Same height and order in every app, so the way
 * out is always in the same corner.
 */
export function AppHeader({
  name,
  tagline,
  logoSrc,
  backHref = siteHref("/tools"),
  backLabel = "Tools",
  nameAs: NameTag = "h1",
  children,
  className,
}: AppHeaderProps) {
  return (
    <header
      data-ui="app-header"
      className={cx(
        // Wraps instead of clipping: when the actions do not fit beside the
        // name they take a second line.
        "flex min-h-12 shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-line bg-surface px-3 py-1.5",
        className,
      )}
    >
      {backHref === null ? null : (
        <>
          <a
            data-ui="link"
            href={backHref}
            className="-ml-1 inline-flex h-8 shrink-0 items-center gap-0.5 rounded-control pl-1 pr-2 font-mono text-xs text-ink-muted no-underline transition-colors duration-150 hover:bg-surface-2 hover:text-accent"
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
            {backLabel}
          </a>
          <span aria-hidden="true" className="h-5 w-px shrink-0 bg-line" />
        </>
      )}
      <div className="flex min-w-0 items-center gap-2.5">
        {logoSrc ? (
          <img src={logoSrc} alt="" className="h-7 w-auto shrink-0" />
        ) : null}
        <NameTag className="truncate font-mono text-sm font-semibold tracking-wide text-ink">
          {name}
        </NameTag>
        {tagline ? (
          <span className="hidden truncate text-xs text-ink-faint lg:inline">
            {tagline}
          </span>
        ) : null}
      </div>
      {children ? (
        <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2">
          {children}
        </div>
      ) : null}
    </header>
  );
}

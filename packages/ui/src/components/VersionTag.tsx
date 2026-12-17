import * as React from "react";
import { cx } from "../cx";
import { buildInfo, versionDetail, versionLabel } from "../version";

export interface VersionTagProps {
  className?: string;
}

/** The release this build belongs to. Hover shows the commit and build date. */
export function VersionTag({ className }: VersionTagProps) {
  return (
    <span
      data-ui="version"
      title={versionDetail(buildInfo)}
      className={cx("tabular inline-block font-mono text-ink-faint", className)}
    >
      {versionLabel(buildInfo)}
    </span>
  );
}

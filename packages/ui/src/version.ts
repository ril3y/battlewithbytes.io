/**
 * Build identity, stamped by `withBattleUi` in each app's next.config.js.
 * Every app in a release carries the same version: they deploy together.
 */
export interface BuildInfo {
  /** Release tag (`v1.0.0`), or a description of an untagged build. */
  version: string;
  /** Short commit the build was made from. */
  commit: string;
  /** Build date, YYYY-MM-DD. */
  built: string;
}

export const buildInfo: BuildInfo = {
  version: process.env.NEXT_PUBLIC_BWB_VERSION || "dev",
  commit: process.env.NEXT_PUBLIC_BWB_COMMIT || "unknown",
  built: process.env.NEXT_PUBLIC_BWB_BUILT || "",
};

/** `v1.0.0` for a release; `v1.0.0-3-gabc1234` or `dev` otherwise. */
export function versionLabel(info: BuildInfo = buildInfo): string {
  return info.version;
}

/**
 * The longer form shown on hover: commit and build date. It says "site
 * release" because a tool may also have a version of its own (BattleTerm
 * does), and the two should not be mistaken for each other.
 */
export function versionDetail(info: BuildInfo = buildInfo): string {
  const parts = [`Site release ${info.version}`];
  if (info.commit && info.commit !== "unknown") parts.push(`commit ${info.commit}`);
  if (info.built) parts.push(`built ${info.built}`);
  return parts.join(" · ");
}

/**
 * Link to a page on the main site from inside a tool app. In production the
 * tools share the site's origin; in development the site runs on its own port.
 */
export function siteHref(path = "/"): string {
  const origin = process.env.NEXT_PUBLIC_BWB_SITE_ORIGIN || "";
  return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
}

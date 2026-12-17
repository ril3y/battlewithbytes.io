const FORMAT = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

/**
 * A post's date as "November 11, 2026".
 *
 * Frontmatter dates are calendar days ("2026-11-11"), which `new Date` reads
 * as midnight UTC. Formatting that in the viewer's timezone showed the day
 * before anywhere west of UTC, and differed from the HTML built in CI, which
 * React reported as a hydration error. Formatting in UTC gives the written
 * day everywhere.
 */
export function formatPostDate(date: string | undefined, fallback = "No date") {
  if (!date) return fallback;
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? fallback : FORMAT.format(parsed);
}

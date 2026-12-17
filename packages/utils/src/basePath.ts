/**
 * Get the base path for the application
 * This handles Next.js basePath configuration for both dev and production.
 * Falls back to the URL pattern /tools/* where the build did not stamp one.
 */
export function getBasePath(): string {
  // Stamped at build time by withBattleUi (packages/ui/next-config.js), so the
  // server-rendered HTML and the browser agree. Reading the URL alone gave ''
  // during prerender and the real path after hydration, which left images
  // rendered on the server pointing at the wrong place.
  const configured = process.env.NEXT_PUBLIC_BWB_BASE_PATH;
  if (configured !== undefined) {
    return configured;
  }
  if (typeof window !== 'undefined') {
    // Auto-detect basePath from URL pattern /tools/<app-name>
    const match = window.location.pathname.match(/^(\/tools\/[^/]+)/);
    if (match) {
      return match[1];
    }
  }
  return '';
}

/**
 * Prefix a path with the application's base path
 * Use this for all fetch() calls to local resources and image src attributes
 *
 * @example
 * // In production at /tools/battlemagic
 * withBasePath('/logo.png') // returns '/tools/battlemagic/logo.png'
 *
 * // In development
 * withBasePath('/logo.png') // returns '/logo.png'
 */
export function withBasePath(path: string): string {
  const basePath = getBasePath();
  // Ensure path starts with /
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${basePath}${normalizedPath}`;
}

/**
 * Where the middle of the visible canvas is, in diagram (world) coordinates.
 *
 * The canvas draws the diagram under `translate(pan) scale(zoom)`, so a
 * screen point maps to the world as `(screen - pan) / zoom`.
 */
export interface CanvasView {
  pan: { x: number; y: number };
  zoom: number;
  /** Size of the canvas element on screen, in pixels. */
  size: { width: number; height: number };
}

export function viewportCenterInWorld({ pan, zoom, size }: CanvasView): { x: number; y: number } {
  return {
    x: (size.width / 2 - pan.x) / zoom,
    y: (size.height / 2 - pan.y) / zoom,
  };
}

/**
 * The on-screen size of the canvas element, or the window's when it has not
 * been laid out (not mounted yet, or a test environment with no layout).
 */
export function measureCanvas(el: { getBoundingClientRect: () => { width: number; height: number } } | null | undefined): {
  width: number;
  height: number;
} {
  const rect = el?.getBoundingClientRect();
  if (rect && rect.width > 0 && rect.height > 0) return { width: rect.width, height: rect.height };
  return { width: window.innerWidth, height: window.innerHeight };
}

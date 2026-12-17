import { viewportCenterInWorld, measureCanvas } from '../viewportCenter';

describe('viewportCenterInWorld', () => {
  it('is half the canvas size when not panned or zoomed', () => {
    expect(viewportCenterInWorld({ pan: { x: 0, y: 0 }, zoom: 1, size: { width: 800, height: 600 } })).toEqual({ x: 400, y: 300 });
  });

  it('follows the pan: world = (screen - pan) / zoom', () => {
    // Content moved 100 right and 50 down, so the screen middle shows world (300, 250).
    expect(viewportCenterInWorld({ pan: { x: 100, y: 50 }, zoom: 1, size: { width: 800, height: 600 } })).toEqual({ x: 300, y: 250 });
  });

  it('divides by the zoom after removing the pan', () => {
    // At 2x with pan (100, 100): (400 - 100) / 2 = 150 and (300 - 100) / 2 = 100.
    expect(viewportCenterInWorld({ pan: { x: 100, y: 100 }, zoom: 2, size: { width: 800, height: 600 } })).toEqual({ x: 150, y: 100 });
  });

  it('round-trips: drawing the result under the transform lands mid-canvas', () => {
    const view = { pan: { x: -240, y: 75 }, zoom: 0.5, size: { width: 1000, height: 700 } };
    const w = viewportCenterInWorld(view);
    expect(w.x * view.zoom + view.pan.x).toBeCloseTo(500);
    expect(w.y * view.zoom + view.pan.y).toBeCloseTo(350);
  });
});

describe('measureCanvas', () => {
  it('uses the element size when it has one', () => {
    expect(measureCanvas({ getBoundingClientRect: () => ({ width: 640, height: 480 }) })).toEqual({ width: 640, height: 480 });
  });

  it('falls back to the window when the element is missing or has no layout', () => {
    const win = { width: window.innerWidth, height: window.innerHeight };
    expect(measureCanvas(null)).toEqual(win);
    expect(measureCanvas({ getBoundingClientRect: () => ({ width: 0, height: 0 }) })).toEqual(win);
  });
});

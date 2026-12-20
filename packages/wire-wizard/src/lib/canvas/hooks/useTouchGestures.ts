import { useEffect, useRef } from 'react';

interface View {
  zoom: number;
  pan: { x: number; y: number };
}

interface UseTouchGesturesProps {
  containerRef: React.RefObject<HTMLDivElement>;
  svgRef: React.RefObject<SVGSVGElement>;
  zoom: number;
  pan: { x: number; y: number };
  setView: (zoom: number, pan: { x: number; y: number }) => void;
  minZoom: number;
  maxZoom: number;
  /** Viewer mode: only the two-finger pinch is handled, so one finger still scrolls the page. */
  readOnly?: boolean;
}

/** Finger travel, in CSS pixels, before a press counts as a drag and not a tap. */
const DRAG_THRESHOLD = 6;

type Gesture =
  // One finger down, not yet moved far enough to be a drag.
  | { kind: 'pending'; id: number; startX: number; startY: number; target: Element }
  // One finger moving the view.
  | { kind: 'pan'; id: number; lastX: number; lastY: number }
  // One finger dragging a part, wire handle or label, replayed as mouse events.
  | { kind: 'drag'; id: number; lastX: number; lastY: number }
  // Two fingers: `world` is the diagram point that sat under their midpoint at the start.
  | { kind: 'pinch'; startDist: number; startZoom: number; world: { x: number; y: number } }
  // A pinch lost a finger: ignore the rest until every finger is up.
  | { kind: 'spent' };

const findTouch = (list: TouchList, id: number): Touch | undefined => {
  for (let i = 0; i < list.length; i++) {
    if (list[i].identifier === id) return list[i];
  }
  return undefined;
};

const fireMouse = (el: Element, type: string, x: number, y: number) => {
  el.dispatchEvent(
    new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      view: window,
      clientX: x,
      clientY: y,
      button: 0,
      buttons: type === 'mouseup' ? 0 : 1,
    }),
  );
};

/**
 * Touch input for the canvas.
 *
 * The canvas is written against mouse events, and a browser only turns a touch
 * into mouse events for a tap. This hook covers the rest:
 * - one finger on a part, handle or label drags it (replayed as mouse events,
 *   so every existing drag path is reused);
 * - one finger on the empty canvas pans the view;
 * - two fingers pinch to zoom around their midpoint, and pan as they move.
 *
 * Taps are left alone so the browser's own click still selects.
 */
export const useTouchGestures = ({
  containerRef,
  svgRef,
  zoom,
  pan,
  setView,
  minZoom,
  maxZoom,
  readOnly = false,
}: UseTouchGesturesProps) => {
  // The listeners are attached once; they read the current view from here.
  const viewRef = useRef<View>({ zoom, pan });
  useEffect(() => {
    viewRef.current = { zoom, pan };
  }, [zoom, pan]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let gesture: Gesture | null = null;

    // In the editor a gesture starts on the drawing itself; dialogs, menus and
    // buttons laid over the canvas keep their normal touch behaviour. The
    // viewer's drawing takes no pointer input, so its touches land on the container.
    const onCanvas = (t: Touch): boolean => {
      const target = t.target as Node | null;
      if (!target) return false;
      if (readOnly) return container.contains(target);
      return !!svgRef.current && svgRef.current.contains(target);
    };

    const endDrag = () => {
      if (gesture?.kind === 'drag' && svgRef.current) {
        fireMouse(svgRef.current, 'mouseup', gesture.lastX, gesture.lastY);
      }
    };

    const startPinch = (a: Touch, b: Touch) => {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const midX = (a.clientX + b.clientX) / 2 - rect.left;
      const midY = (a.clientY + b.clientY) / 2 - rect.top;
      const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (dist === 0) return;
      const view = viewRef.current;
      gesture = {
        kind: 'pinch',
        startDist: dist,
        startZoom: view.zoom,
        world: { x: (midX - view.pan.x) / view.zoom, y: (midY - view.pan.y) / view.zoom },
      };
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        const t = e.touches[0];
        gesture =
          !readOnly && onCanvas(t)
            ? { kind: 'pending', id: t.identifier, startX: t.clientX, startY: t.clientY, target: t.target as Element }
            : null;
        return;
      }
      if (e.touches.length === 2 && onCanvas(e.touches[0]) && onCanvas(e.touches[1])) {
        // A second finger turns a drag in progress into a pinch.
        endDrag();
        startPinch(e.touches[0], e.touches[1]);
        if (gesture?.kind === 'pinch' && e.cancelable) e.preventDefault();
        return;
      }
      endDrag();
      gesture = gesture ? { kind: 'spent' } : null;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!gesture || gesture.kind === 'spent') return;
      const svg = svgRef.current;
      if (!svg) return;

      if (gesture.kind === 'pinch') {
        if (e.touches.length < 2) return;
        if (e.cancelable) e.preventDefault();
        const [a, b] = [e.touches[0], e.touches[1]];
        const rect = svg.getBoundingClientRect();
        const midX = (a.clientX + b.clientX) / 2 - rect.left;
        const midY = (a.clientY + b.clientY) / 2 - rect.top;
        const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        const nextZoom = Math.min(Math.max(minZoom, gesture.startZoom * (dist / gesture.startDist)), maxZoom);
        // Keep the diagram point the pinch started on under the fingers.
        const next = { x: midX - gesture.world.x * nextZoom, y: midY - gesture.world.y * nextZoom };
        viewRef.current = { zoom: nextZoom, pan: next };
        setView(nextZoom, next);
        return;
      }

      const t = findTouch(e.touches, gesture.id);
      if (!t) return;

      if (gesture.kind === 'pending') {
        if (Math.hypot(t.clientX - gesture.startX, t.clientY - gesture.startY) < DRAG_THRESHOLD) return;
        if (e.cancelable) e.preventDefault();
        if (gesture.target === svg) {
          gesture = { kind: 'pan', id: gesture.id, lastX: gesture.startX, lastY: gesture.startY };
        } else {
          // Press where the finger first landed, so the grab offset is right.
          const target = gesture.target.isConnected ? gesture.target : svg;
          fireMouse(target, 'mousedown', gesture.startX, gesture.startY);
          gesture = { kind: 'drag', id: gesture.id, lastX: gesture.startX, lastY: gesture.startY };
          // The press has to render before a move can act on it; the next
          // touchmove carries the motion.
          return;
        }
      }

      if (e.cancelable) e.preventDefault();

      if (gesture.kind === 'pan') {
        const view = viewRef.current;
        const next = { x: view.pan.x + (t.clientX - gesture.lastX), y: view.pan.y + (t.clientY - gesture.lastY) };
        gesture.lastX = t.clientX;
        gesture.lastY = t.clientY;
        // Several moves can arrive before React renders: keep our copy current.
        viewRef.current = { zoom: view.zoom, pan: next };
        setView(view.zoom, next);
        return;
      }

      if (gesture.kind === 'drag') {
        gesture.lastX = t.clientX;
        gesture.lastY = t.clientY;
        fireMouse(svg, 'mousemove', t.clientX, t.clientY);
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (!gesture) return;
      if (gesture.kind === 'pinch') {
        gesture = e.touches.length === 0 ? null : { kind: 'spent' };
        return;
      }
      if (gesture.kind === 'spent') {
        if (e.touches.length === 0) gesture = null;
        return;
      }
      if (findTouch(e.touches, gesture.id)) return;
      endDrag();
      gesture = null;
    };

    container.addEventListener('touchstart', onTouchStart, { passive: false });
    container.addEventListener('touchmove', onTouchMove, { passive: false });
    container.addEventListener('touchend', onTouchEnd);
    container.addEventListener('touchcancel', onTouchEnd);
    return () => {
      container.removeEventListener('touchstart', onTouchStart);
      container.removeEventListener('touchmove', onTouchMove);
      container.removeEventListener('touchend', onTouchEnd);
      container.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [containerRef, svgRef, setView, minZoom, maxZoom, readOnly]);
};

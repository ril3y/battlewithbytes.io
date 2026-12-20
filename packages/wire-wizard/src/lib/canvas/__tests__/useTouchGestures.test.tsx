import React, { useRef } from 'react';
import { render } from '@testing-library/react';
import { useTouchGestures } from '../hooks/useTouchGestures';

type Pt = { id: number; x: number; y: number; target: Element };

// jsdom has no Touch constructor: a plain event carrying a `touches` list is
// all the hook reads.
const touch = (el: Element, type: string, pts: Pt[]) => {
  const e = new Event(type, { bubbles: true, cancelable: true });
  const list = pts.map((p) => ({ identifier: p.id, clientX: p.x, clientY: p.y, target: p.target }));
  Object.defineProperty(e, 'touches', { value: list });
  el.dispatchEvent(e);
  return e;
};

const setup = (readOnly = false) => {
  const setView = jest.fn();
  const mouse: string[] = [];
  const Harness = () => {
    const containerRef = useRef<HTMLDivElement>(null);
    const svgRef = useRef<SVGSVGElement>(null);
    useTouchGestures({
      containerRef, svgRef, zoom: 1, pan: { x: 0, y: 0 }, setView, minZoom: 0.1, maxZoom: 5, readOnly,
    });
    const log = (e: React.MouseEvent) => mouse.push(`${e.type}@${e.clientX},${e.clientY}`);
    return (
      <div ref={containerRef} data-testid="container">
        <svg ref={svgRef} data-testid="svg" onMouseDown={log} onMouseMove={log} onMouseUp={log}>
          <rect data-testid="part" />
        </svg>
        <button data-testid="overlay" />
      </div>
    );
  };
  const utils = render(<Harness />);
  return {
    setView,
    mouse,
    container: utils.getByTestId('container'),
    svg: utils.getByTestId('svg'),
    part: utils.getByTestId('part'),
    overlay: utils.getByTestId('overlay'),
  };
};

describe('useTouchGestures', () => {
  it('pans the view when one finger drags the empty canvas', () => {
    const { svg, setView, mouse } = setup();
    touch(svg, 'touchstart', [{ id: 1, x: 100, y: 100, target: svg }]);
    const move = touch(svg, 'touchmove', [{ id: 1, x: 130, y: 80, target: svg }]);
    expect(setView).toHaveBeenLastCalledWith(1, { x: 30, y: -20 });
    expect(move.defaultPrevented).toBe(true);
    touch(svg, 'touchmove', [{ id: 1, x: 140, y: 80, target: svg }]);
    expect(setView).toHaveBeenLastCalledWith(1, { x: 40, y: -20 });
    expect(mouse).toEqual([]);
  });

  it('leaves a tap alone so the browser can click', () => {
    const { svg, part, setView, mouse } = setup();
    touch(part, 'touchstart', [{ id: 1, x: 100, y: 100, target: part }]);
    const move = touch(part, 'touchmove', [{ id: 1, x: 102, y: 101, target: part }]);
    touch(svg, 'touchend', []);
    expect(move.defaultPrevented).toBe(false);
    expect(setView).not.toHaveBeenCalled();
    expect(mouse).toEqual([]);
  });

  it('replays a one-finger drag on a part as mouse events', () => {
    const { svg, part, setView, mouse } = setup();
    touch(part, 'touchstart', [{ id: 1, x: 100, y: 100, target: part }]);
    touch(part, 'touchmove', [{ id: 1, x: 110, y: 100, target: part }]);
    touch(part, 'touchmove', [{ id: 1, x: 120, y: 105, target: part }]);
    touch(svg, 'touchend', []);
    expect(mouse).toEqual(['mousedown@100,100', 'mousemove@120,105', 'mouseup@120,105']);
    expect(setView).not.toHaveBeenCalled();
  });

  it('zooms around the midpoint of a two-finger pinch', () => {
    const { svg, setView } = setup();
    const a = { id: 1, x: 100, y: 200, target: svg };
    const b = { id: 2, x: 200, y: 200, target: svg };
    touch(svg, 'touchstart', [a, b]);
    // Fingers spread to twice the distance around the same midpoint (150, 200).
    touch(svg, 'touchmove', [{ ...a, x: 50 }, { ...b, x: 250 }]);
    expect(setView).toHaveBeenLastCalledWith(2, { x: -150, y: -200 });
  });

  it('clamps the pinch zoom', () => {
    const { svg, setView } = setup();
    const a = { id: 1, x: 100, y: 0, target: svg };
    const b = { id: 2, x: 110, y: 0, target: svg };
    touch(svg, 'touchstart', [a, b]);
    touch(svg, 'touchmove', [{ ...a, x: 0 }, { ...b, x: 1000 }]);
    expect(setView.mock.calls.at(-1)?.[0]).toBe(5);
  });

  it('ends a drag when a second finger starts a pinch', () => {
    const { svg, part, mouse, setView } = setup();
    const a = { id: 1, x: 100, y: 100, target: part };
    touch(part, 'touchstart', [a]);
    touch(part, 'touchmove', [{ ...a, x: 120 }]);
    touch(part, 'touchstart', [{ ...a, x: 120 }, { id: 2, x: 220, y: 100, target: svg }]);
    expect(mouse).toEqual(['mousedown@100,100', 'mouseup@100,100']);
    touch(svg, 'touchmove', [{ ...a, x: 70 }, { id: 2, x: 270, y: 100, target: svg }]);
    expect(setView).toHaveBeenLastCalledWith(2, { x: -170, y: -100 });
  });

  it('ignores touches on controls laid over the canvas', () => {
    const { overlay, setView, mouse } = setup();
    touch(overlay, 'touchstart', [{ id: 1, x: 10, y: 10, target: overlay }]);
    const move = touch(overlay, 'touchmove', [{ id: 1, x: 80, y: 80, target: overlay }]);
    expect(move.defaultPrevented).toBe(false);
    expect(setView).not.toHaveBeenCalled();
    expect(mouse).toEqual([]);
  });

  it('in a viewer, leaves one finger to the page and still pinches', () => {
    const { container, setView } = setup(true);
    const a = { id: 1, x: 100, y: 200, target: container };
    touch(container, 'touchstart', [a]);
    const move = touch(container, 'touchmove', [{ ...a, y: 300 }]);
    expect(move.defaultPrevented).toBe(false);
    expect(setView).not.toHaveBeenCalled();
    const b = { id: 2, x: 200, y: 200, target: container };
    touch(container, 'touchstart', [a, b]);
    touch(container, 'touchmove', [{ ...a, x: 50 }, { ...b, x: 250 }]);
    expect(setView).toHaveBeenLastCalledWith(2, { x: -150, y: -200 });
  });
});

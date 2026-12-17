"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button, Checkbox, Dialog } from "@battlewithbytes/ui";

/**
 * First-visit walkthrough for the Wire Wizard editor.
 *
 * - Shows a multi-step card explaining the tool + linking to the GitHub
 *   issue tracker so people can request new components.
 * - When a step targets a HeaderBar button (data-wire-wizard-tour="..."),
 *   a ring is drawn around that element.
 * - "Don't show this again" sets localStorage `wire-wizard-tour-completed`,
 *   which suppresses the tour on subsequent visits.
 */

const TOUR_STORAGE_KEY = "wire-wizard-tour-completed";
const ISSUES_URL =
  "https://github.com/battlewithbytes/battlewithbytes.io/issues";

interface Step {
  title: string;
  body: React.ReactNode;
  /** Optional selector: if set, a ring is drawn around the matched element. */
  highlight?: string;
}

const STEPS: Step[] = [
  {
    title: "Welcome to Wire Wizard",
    body: (
      <>
        <p>
          A wiring-diagram editor I built for my own electrical projects (the
          golf-cart harness loaded right now is one of them).
        </p>
        <p className="text-warn">
          Heads up: this is beta software, built mainly for my own use.
          You&apos;re welcome to play with it, but things may break.
        </p>
        <p>
          Missing a component? Found a bug?{" "}
          <a
            href={ISSUES_URL}
            target="_blank"
            rel="noreferrer"
            data-ui="link"
            className="text-accent underline underline-offset-2 hover:text-accent-hover"
          >
            Open an issue on GitHub
          </a>
          .
        </p>
      </>
    ),
  },
  {
    title: "This is a demo diagram: edit away",
    body: (
      <>
        <p>
          Drag blocks around. Shift-click a connection point to start a wire and
          click another point to connect them. Double-click any component to
          open its Configure dialog.
        </p>
        <p className="text-ink-muted">
          Everything auto-saves to your browser&apos;s localStorage so you can
          come back to it later.
        </p>
      </>
    ),
  },
  {
    title: 'Start fresh with "New"',
    body: (
      <p>
        Click <strong className="font-semibold text-ink">New</strong> in the
        top-left of the header to clear the canvas and start your own diagram
        from scratch.
      </p>
    ),
    highlight: '[data-wire-wizard-tour="new"]',
  },
  {
    title: "Add components from the catalog",
    body: (
      <p>
        Hit <strong className="font-semibold text-ink">Components</strong> to
        browse the component library: contactors, fuses, bus bars, amps,
        switches, RCA inputs, hub motors, and more. Click one to drop it on the
        canvas.
      </p>
    ),
    highlight: '[data-wire-wizard-tour="components"]',
  },
  {
    title: "Export when you're done",
    body: (
      <>
        <p>
          <strong className="font-semibold text-ink">Export</strong> downloads a
          JSON file of your diagram. You can also embed a saved diagram in any
          project page on this site:
        </p>
        <pre className="overflow-auto rounded-control border border-line bg-ground px-3 py-2.5 font-mono text-xs text-ink-muted">{`import diagram from './wiring.json';
<WireWizardViewer diagram={diagram} />`}</pre>
      </>
    ),
    highlight: '[data-wire-wizard-tour="export"]',
  },
];

export function WireWizardWelcomeTour() {
  const [open, setOpen] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [dontShow, setDontShow] = useState(false);
  const [highlightRect, setHighlightRect] = useState<DOMRect | null>(null);

  // Show the tour on first mount when the suppress flag isn't set.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!localStorage.getItem(TOUR_STORAGE_KEY)) {
      setOpen(true);
    }
  }, []);

  // Recompute the highlight rect whenever the step (or window size) changes.
  useEffect(() => {
    if (!open) {
      setHighlightRect(null);
      return;
    }
    const step = STEPS[stepIdx];
    if (!step.highlight) {
      setHighlightRect(null);
      return;
    }
    const update = () => {
      const el = document.querySelector(step.highlight!) as HTMLElement | null;
      if (el) setHighlightRect(el.getBoundingClientRect());
      else setHighlightRect(null);
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [open, stepIdx]);

  const close = useCallback(() => {
    if (dontShow && typeof window !== "undefined") {
      localStorage.setItem(TOUR_STORAGE_KEY, "1");
    }
    setOpen(false);
  }, [dontShow]);

  if (!open) return null;

  const step = STEPS[stepIdx];
  const isLast = stepIdx === STEPS.length - 1;
  const isFirst = stepIdx === 0;

  return (
    <Dialog
      open
      onClose={close}
      size="md"
      title={step.title}
      description={`Step ${stepIdx + 1} of ${STEPS.length}`}
      footer={
        <>
          <Checkbox
            className="mr-auto text-xs text-ink-muted"
            label="Don't show this again"
            checked={dontShow}
            onChange={(e) => setDontShow(e.target.checked)}
          />
          <Button
            size="sm"
            variant="ghost"
            disabled={isFirst}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
          >
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            Back
          </Button>
          {isLast ? (
            <Button size="sm" variant="primary" onClick={close}>
              Got it
            </Button>
          ) : (
            <Button
              size="sm"
              variant="primary"
              onClick={() =>
                setStepIdx((i) => Math.min(STEPS.length - 1, i + 1))
              }
            >
              Next
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Button>
          )}
        </>
      }
    >
      {/* Ring around the header button this step is about. It sits inside
          the dialog so it is drawn above the dialog's backdrop. */}
      {highlightRect && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-panel border-2 border-accent"
          style={{
            top: highlightRect.top - 6,
            left: highlightRect.left - 6,
            width: highlightRect.width + 12,
            height: highlightRect.height + 12,
          }}
        />
      )}
      <div className="space-y-3 text-sm leading-relaxed text-ink">
        {step.body}
      </div>
    </Dialog>
  );
}

export default WireWizardWelcomeTour;

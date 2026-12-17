"use client";

import { AppFooter, AppHeader } from "@battlewithbytes/ui";
import {
  WireWizardEditor,
  type DiagramData,
} from "@battlewithbytes/wire-wizard";
import "@battlewithbytes/wire-wizard/styles/editor.css";
import demoDiagram from "./demo-diagram.json";
import WireWizardWelcomeTour from "@/components/WireWizardWelcomeTour";

// Bundle the demo diagram (golf-cart wiring harness) so first-time visitors
// with no autosave see a populated example. Users who've already saved a
// diagram in localStorage under `wire-wizard-diagram` continue to see their
// work — DiagramProvider's load-on-mount prefers stored state over
// `initialDiagram`.
const initialDiagram = demoDiagram as unknown as DiagramData;

export default function WireWizardPage() {
  // The shared tool header and footer live here, not in layout.tsx: the
  // layout also wraps /tools/wire-wizard/embed, which must stay a bare
  // full-size viewer inside its iframe.
  return (
    <div className="flex h-dvh w-screen flex-col overflow-hidden bg-ground">
      <AppHeader
        name="Wire Wizard"
        tagline="Wiring diagram editor"
        logoSrc="/wire_wizard.png"
      />
      <div className="relative min-h-0 flex-1">
        <WireWizardEditor
          fullScreen={false}
          branding={false}
          initialDiagram={initialDiagram}
        />
      </div>
      <AppFooter />
      <WireWizardWelcomeTour />
    </div>
  );
}

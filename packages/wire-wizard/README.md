# @battlewithbytes/wire-wizard

Interactive wiring-diagram editor and read-only viewer. Used by the
`/tools/wire-wizard` route on the main site, and embeddable into MDX
project pages via `<WireWizardViewer diagram={...} />`.

## Usage

```tsx
import { WireWizardEditor, WireWizardViewer } from '@battlewithbytes/wire-wizard';

// Full editor
<WireWizardEditor fullScreen />

// Read-only embed in MDX
import diagram from './wiring.json';
<WireWizardViewer diagram={diagram} height={500} />
```

## Data from outside

Diagram JSON from files, links or storage is untrusted. The package checks it
before use:

- `parseDiagram(value)` / `parseDiagramJson(text)` validate the diagram shape,
  colors and wire gauges and throw `DiagramValidationError` naming the bad field.
  The viewer, the editor's import and autosave all use them; an autosave that
  fails validation is copied to `<storageKey>:rejected` (and autosave stops if
  that copy cannot be written).
- Component config is clamped to each component's schema before generation,
  and generated SVG is sanitized (allowlisted SVG elements, no event handlers,
  no external references).

`generateComponent` needs a DOM (it sanitizes with `DOMParser`), so call it in
the browser, not during server rendering.

## Test

```
pnpm --filter @battlewithbytes/wire-wizard test
```

## Build

```
pnpm --filter @battlewithbytes/wire-wizard build
```

Produces `dist/` consumed by `apps/web`.

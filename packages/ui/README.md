# @battlewithbytes/ui

The theme and components every Battle With Bytes app shares. Consumed as
TypeScript source: each app bundles its own copy into its static export, so
the apps stay self-contained.

## Wiring an app

```js
// next.config.js
const { withBattleUi } = require("@battlewithbytes/ui/next-config");
module.exports = withBattleUi(nextConfig);
```

```css
/* src/app/globals.css */
@import "tailwindcss";
@import "@battlewithbytes/ui/theme.css";
```

```tsx
// src/app/layout.tsx
import { AppFooter, AppHeader } from "@battlewithbytes/ui";
import { bwbFontClassName } from "@battlewithbytes/ui/fonts";

<html lang="en" className={bwbFontClassName}>
  <body className="flex min-h-screen flex-col">
    <AppHeader name="My Tool" />
    <div className="flex-1">{children}</div>
    <AppFooter />
  </body>
</html>
```

`withBattleUi` stamps the build with the release version (the pushed `v*` tag
on a release build, `git describe` otherwise), the commit and the build date.
`AppFooter` shows it; `buildInfo`, `versionLabel()` and `versionDetail()` give
it to code.

## Tokens (`src/theme.css`)

Use these through Tailwind utilities (`bg-surface`, `text-ink-muted`,
`border-line`, `rounded-control`) rather than palette colours or hex values.

| Token | Use |
|---|---|
| `ground` | the page |
| `surface`, `surface-2`, `surface-3` | bars and panels; raised or hovered; pressed or selected |
| `line`, `line-strong` | dividers; the edge of a panel or a neutral button |
| `line-control` | the edge of an input or select (3:1 against every surface) |
| `ink`, `ink-muted`, `ink-faint` | text; secondary text; labels and placeholders |
| `accent`, `accent-hover`, `on-accent` | the one main action, links, "ok" state; text on an accent fill |
| `info`, `violet`, `warn`, `danger` | state colours, never decoration |
| `radius-control` (6px), `radius-panel` (8px) | controls; panels and dialogs |

Geist Mono (`font-mono`) is for controls, data and status; Geist (`font-sans`)
for prose.

## Components

| Component | Notes |
|---|---|
| `AppHeader` | back link to the site's tools page, logo, name (the page `h1` unless `nameAs="p"`), actions on the right. `backHref={null}` for a tool embedded in another page |
| `AppFooter`, `StatusItem` | status items on the left, `actions` and the version on the right. Wraps rather than clips |
| `VersionTag` | the release version on its own |
| `Button`, `IconButton`, `buttonClasses()` | variants `primary` (one per view), `outline`, `secondary` (default), `ghost` (toolbars), `danger`; sizes `xs` to `lg`. `IconButton` requires `label`. A toggle that is on sets `aria-pressed` |
| `Dialog` | the browser's `<dialog>`: focus stays inside, Escape and the backdrop close it unless `dismissible={false}`, focus returns to the opener. Controlled with `open`/`onClose`. Mark the control to focus on opening with `data-autofocus` (React's `autoFocus` runs too early) |
| `Field`, `Input`, `Textarea`, `Select`, `Checkbox` | `Field` gives one control its label, hint and error. `Select` and `Checkbox` are the native elements |
| `Menu`, `MenuItem`, `MenuSeparator` | a list of commands for a drop-down or context menu: arrow keys, Home and End move between items. The app positions it and decides when it is open; `focusFirst` moves focus in when it appears and `onClose` is called on Escape |
| `Tooltip` | a short description on hover or keyboard focus, linked with `aria-describedby` while it shows, placed against the viewport so nothing clips it. Passes other props to its child, so it can sit between a `Field` and its control |
| `Panel`, `Badge`, `Kbd`, `PageTitle` | framed section; state pill; key cap; the `< Title />` page heading |
| `shortcutBlocked(event)`, `isEditableTarget(el)` | every `window`/`document` key listener asks this first: a modal dialog does not stop keys reaching the page, so without it shortcuts act on what is behind the dialog |
| `useLeaveGuard(active)` | asks before the page is left, for a live connection or unsaved work |

## Legacy rules and `data-ui`

Apps still carry global rules for bare `a`, `button` and `input` elements from
before this package. They are scoped with `:where(:not([data-ui]))`, and every
link and control rendered here sets a `data-ui` attribute, so old markup keeps
its look and shared components are not restyled. When an app no longer needs
its legacy rules, delete them.

## Checks

```sh
pnpm --filter @battlewithbytes/ui lint
pnpm --filter @battlewithbytes/ui type-check
pnpm --filter @battlewithbytes/ui test
```

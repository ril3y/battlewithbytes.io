# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

- Always run the linter on new and modified code. Lint gates the build: the repo is at zero warnings and CI runs `pnpm run lint` before `pnpm run build`.
- `pnpm` may not be on PATH; `corepack pnpm <args>` runs the version pinned in `package.json`.

## What this is

A pnpm + Turborepo monorepo for battlewithbytes.io: a static Next.js site plus a set of standalone browser tools. Everything is client-side only (static export to GitHub Pages); do not add server-side code, API routes, or anything that needs `next start` in production.

## Commands

Run from the repo root (Node >= 20.10, pnpm 9):

```sh
pnpm install
pnpm dev:app <app>          # one app on its fixed port (scripts/dev.js; --list shows apps)
pnpm dev:all                # all apps (scripts/dev-all.js; --group tools for tools only)
pnpm build                  # turbo build of everything (WASM packages first)
pnpm lint                   # ESLint in every package
pnpm type-check
pnpm test                   # Jest where configured (battleforge, battlemagic, mosfet-calculator, ucan, packages/wire-wizard)
pnpm lint:rust / pnpm format:rust
pnpm blog                   # interactive blog post manager for apps/web
```

Scope to one package with a turbo filter, e.g. `pnpm turbo run lint --filter=@battlewithbytes/battlemagic`.

Single test file / test name (run inside the app directory):

```sh
cd apps/battlemagic && pnpm jest src/__tests__/path/to/file.test.ts -t "test name"
```

Rust (`packages/battlemagic-core`), matching CI:

```sh
wasm-pack test --node --all-features
cargo clippy --all-features -- -D warnings
cargo fmt --check
```

`scripts/test-ci-locally.sh` replays the CI pipeline in an Ubuntu Docker container.

## Architecture

### Apps and deployment layout

`.github/workflows/deploy.yml` builds every app and merges their `out/` directories into one GitHub Pages site. It runs only when a `v*` tag is pushed (or on manual dispatch): merging to `master` does not deploy. To release, tag a commit that is on `master` and has a green CI run (`git tag vX.Y.Z && git push origin vX.Y.Z`); the workflow refuses anything else.


| App | Served at | Dev port |
|---|---|---|
| `apps/web` | `/` | 5555 |
| `apps/mosfet-calculator` | `/tools/mosfet-calculator` | 5561 |
| `apps/ohms-law-calculator` | `/tools/ohms-law-calculator` | 5562 |
| `apps/battleterm` | `/tools/battleterm` | 5564 |
| `apps/ucan` | `/tools/ucan` | 5565 |
| `apps/battleforge` | `/tools/battleforge` | 5566 |
| `apps/battlemagic` | `/tools/battlemagic` | 5567 |

Each tool app sets `output: 'export'` and a production-only `basePath`/`assetPrefix` of `/tools/<app>` in `next.config.js`, so asset and link paths work unprefixed in dev but are prefixed in production. A new tool app needs: that config wrapped in `withBattleUi` (see Shared UI below), an entry in `scripts/dev.js` ports, the app list in `deploy.yml`, and a card in `apps/web/src/app/tools/page.tsx`. Wire Wizard is the exception: it is a library (`packages/wire-wizard`) rendered inside the web app at `/tools/wire-wizard`.

### Shared packages

- `packages/eslint-config` — flat config shared by all apps (`next.mjs`) and libraries (`library.mjs`). Rules that commonly bite: `no-explicit-any`, `react-hooks/exhaustive-deps`, `no-unused-vars` (prefix with `_` to mark intentionally unused). If a rule must be broken, use a targeted `eslint-disable-next-line ... -- reason`, not a config change.
- `packages/tsconfig` — shared TS base.
- `packages/ui` — the shared theme and components; see Shared UI below.
- `packages/utils` — shared TS utilities; `packages/battleterm` — Web Serial terminal component consumed by `apps/battleterm` (built with `tsc` to `dist/`).

### Shared UI (`packages/ui`)

Every app takes its look from `@battlewithbytes/ui`, consumed as TypeScript source (no build step; `withBattleUi` adds it to `transpilePackages`), so each static export still bundles its own copy. `packages/ui/README.md` lists the tokens and components.

- An app's `next.config.js` ends in `module.exports = withBattleUi(nextConfig)` (from `@battlewithbytes/ui/next-config`). That stamps `NEXT_PUBLIC_BWB_VERSION/COMMIT/BUILT` (the pushed `v*` tag on a release build, `git describe` otherwise), plus the base path and the main site's origin.
- An app's `globals.css` starts with `@import "tailwindcss"; @import "@battlewithbytes/ui/theme.css";`. Tailwind is v4, configured in CSS: there are no `tailwind.config.*` files, and colours come from the theme tokens (`bg-surface`, `text-ink-muted`, `border-line`, `text-accent`, …), not from Tailwind's grey/green palette or hex literals.
- The root layout puts `bwbFontClassName` (from `@battlewithbytes/ui/fonts`) on `<html>`, and every tool renders `AppHeader` at the top and `AppFooter` at the bottom; the footer shows the release version.
- New UI uses the shared `Button`, `IconButton`, `Dialog`, `Menu`, `Tooltip`, `Field`/`Input`/`Select`/`Checkbox`, `Panel`, `Badge` and lucide icons, not hand-rolled equivalents or emoji. Apps still carry older global rules for bare `a`/`button`/`input`, scoped with `:where(:not([data-ui]))`; shared components set `data-ui` to opt out. Delete an app's legacy rules once nothing in it depends on them.
- A key listener on `window` or `document` starts with `if (shortcutBlocked(e)) return;` (from `@battlewithbytes/ui`): keys pressed inside a modal `Dialog` still reach the page, so an unguarded shortcut acts on whatever is behind it. Inside a `Dialog`, mark the field to focus with `data-autofocus`; React's `autoFocus` does nothing there.
- `packages/wire-wizard` is publishable and must not depend on `packages/ui`: it reads the same tokens as CSS variables with fallbacks (`src/components/ui/theme.ts`) and the web app draws the header and footer around it.
- Wire Wizard component generators (`packages/wire-wizard/src/lib/component-library/components/<id>/`) keep every wire point on the 5 px canvas grid, and width + height a multiple of 10 so a rotated block stays on it; `__tests__/grid.test.ts` checks all of them at every option and scale. A wire cannot run straight into a point that is off the grid. A block stores its own size and points, so a generator change that moves a point or changes a size (the layout snapshot in `grid.test.ts` fails) also bumps `COMPONENT_GEOMETRY_VERSION` and lists the component under the new version in `GEOMETRY_CHANGES`: `lib/components/upgradeGeometry.ts` then lays older saved blocks of that component out again when a diagram loads.

### WASM pipeline

Turbo's `build` and `dev` depend on `^build:wasm`, so Rust crates compile before the apps that use them:

- `packages/battlemagic-core` (wasm-pack `--target web`) and `packages/battlemagic-analyzer` (wasm-pack `--target bundler`) produce `pkg/` consumed by `apps/battlemagic` (firmware/binary analysis, disassembly, CFG, GDB). Requires `wasm-pack` and the `wasm32-unknown-unknown` target (`rust-toolchain.toml`).
- battlemagic's Jest maps `battlemagic-analyzer/pkg/*` to a mock (`src/__tests__/mocks/MockAnalyzer.ts`) because WASM can't load in Jest; only `*.test.ts(x)` files are suites.
- `apps/battleforge` (in-browser embedded compiler/IDE) does not build its compilers here: its `prebuild` runs `scripts/download-wasm.js`, which fetches prebuilt Clang/LLD/Capstone/Unicorn WASM from GitHub releases of `battlewithbytes/battleforge_boards` into `public/wasm/` (set `GITHUB_TOKEN` to avoid rate limits). Rebuilding those binaries uses the `wasm:build:*` / `wasm:release*` scripts and the build box below. Board definitions come from the git submodule `apps/battleforge/src/data/boards`; clone/checkout with `--recurse-submodules`.

### Web app content (`apps/web`)

- Blog posts and projects are MDX at `src/content/{blog,projects}/<slug>/index.mdx`, images at `public/images/{blog,projects}/<slug>/`.
- Frontmatter: `title`, `date`, `excerpt`, `tags`, `author`, `enabled`. `enabled: false` marks a draft and must be excluded from listings, the RSS feed and the QuakeTerminal (the `~` drop-down terminal) listing.
- `dev` and `prebuild` run `scripts/generate-blog-data.js` (writes `public/blog-data.json`); `prebuild` also runs `check-image-sizes.js` (fails the build on any shipped image over 600 KB; recompress or convert to WebP) and `generate-rss.js`. After editing content outside `pnpm dev`, rerun the generator.

## Build Infrastructure

### Clang WASM Build Box

A dedicated build server is available for compiling Clang/LLVM WASM binaries:

- **Host:** 192.168.1.62 (Proxmox container)
- **CPU:** 128 threads available
- **User:** builder
- **SSH Key:** `%USERPROFILE%\.ssh\buildbox_key` (Windows) or `~/.ssh/buildbox_key` (Linux/Mac)
- **Connect:** `ssh builder@192.168.1.62`

Use this box when rebuilding the Clang ARM WASM binary (`clang-arm.wasm`) which requires significant RAM and CPU. See `docs/BUILDING_CLANG.md` for full build instructions. `apps/battleforge/scripts/build-remote.js` (`pnpm --filter @battlewithbytes/battleforge wasm:build:<target>`) drives builds there; `buildbox-scripts/` holds the scripts run on the box.

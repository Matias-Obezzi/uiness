<div align="center">

<img src="assets/logo.png" alt="" width="88" height="88" />

# uiness

*React UI primitives with a bit of magic.*

[Documentation](https://uiness.vercel.app) · [Components](https://uiness.vercel.app/docs/components/button) · [Issues](https://github.com/Matias-Obezzi/uiness/issues)

</div>

UI primitives for React, published under the `@uiness` scope.

| Package | Description |
| --- | --- |
| [`@uiness/image`](packages/image) | `<img>` with loading transitions: blur, pixelate, fade, reveal, real download progress. |
| [`@uiness/island`](packages/island) | Dynamic Island for the web: morphing pill for statuses, live activities, alerts and confirms. |
| [`@uiness/fx`](packages/fx) | Canvas image effects: pixelate, dither, palettes, glitch, CRT, ASCII, composable and animatable. |
| [`@uiness/toast`](packages/toast) | Toasts and notifications: `toast()` function, stacked `<Toaster />`, promises, actions, swipe to dismiss. |
| [`@uiness/scroll`](packages/scroll) | Scroll-linked motion: progress through the viewport, parallax, active section. Zero dependencies. |
| [`@uiness/dnd`](packages/dnd) | Drag and drop primitives: sortable lists, cards across columns, grids in two directions, free dragging. Pointer or keyboard, zero dependencies. |
| [`@uiness/choreo`](packages/choreo) | Animates a whole site from what is already on the page: inspects the DOM, gives every element an entrance, cascades, counters and hover touches. |
| [`@uiness/transitions`](packages/transitions) | View transitions between pages and states, declared per element: shared elements that morph, parts that stay put, entrances, exits and staggered lists, and a page effect that reverses going back. React Router, Next.js, sites of separate pages or any state change. |
| [`@uiness/three`](packages/three) | 3D model viewer and stage: lazy loading, orbit controls, demand rendering, shadows and lighting. Core controller without React. |
| [`@uiness/map`](packages/map) | Maps with zero dependencies: OpenStreetMap or any XYZ tiles, markers, popups, pan and zoom by pointer, touch or keyboard, and the same API on Google Maps or Apple Maps. |
| [`@uiness/card-validator`](packages/card-validator) | Card checks for the server (brand, Luhn, expiry, security code), and the bank behind a card from its first digits through a cached endpoint of your own. |
| [`@uiness/slop-lint`](packages/slop-lint) | Finds the patterns that make generated interfaces look alike (gradient text, the default purple palette, eyebrows, rows of icon cards, motion everywhere, filler copy) in source files, and checks a rendered page for overflow, overlaps and small touch targets. Text, JSON, GitHub and SARIF output. |
| [`@uiness/ui`](packages/ui) | Radix + Tailwind components distributed through a shadcn registry, includes island, image, fx and toast items, plus motion pieces: spotlights, marquees, typewriters, tilting cards. |

## AI and MCP

Coding agents can search the registry, read the docs and fetch any item's source through the MCP server at `https://uiness.vercel.app/api/mcp` (Streamable HTTP, no key). Every docs page is also served as Markdown (add `.md` to its address), with an index at [`/llms.txt`](https://uiness.vercel.app/llms.txt) and everything in [`/llms-full.txt`](https://uiness.vercel.app/llms-full.txt), the `uiness-skill` registry item installs a skill with the project's conventions, three more skills plan pages, review them for the template look and add motion, and [ready-made prompts](https://uiness.vercel.app/docs/prompts) ask for a page without getting the generic one. Setup for Claude Code, Cursor, VS Code, Windsurf, Codex, Gemini CLI, Zed and others: [AI and MCP](https://uiness.vercel.app/docs/ai).

## Development

```bash
pnpm install
pnpm --filter docs dev   # docs and live demos on http://localhost:5174
pnpm test
pnpm build
pnpm lint
pnpm lint:react          # Rules of Hooks and React Compiler rules over the registry
```

Every package and every registry component has a live demo in the docs site, under `apps/docs`. That is where you try a change: `src/demos` holds one file per demo and `src/content` the pages that show them.

Releases use [Changesets](https://github.com/changesets/changesets): run `pnpm changeset` with your change, merge, and the release workflow opens a version PR and publishes to npm when it lands.

## Publishing

**Packages to npm.** Releases go through Changesets and the `Release` workflow:

1. Log in once (`npm login`) and create the `uiness` organization on npmjs.com so the `@uiness` scope is yours.
2. Create an npm granular access token with publish rights and add it to the GitHub repository as the `NPM_TOKEN` secret.
3. Every change that should ship gets a changeset (`pnpm changeset`). On push to `main`, the workflow opens a "Version Packages" pull request; merging it publishes the bumped packages with provenance.

To publish by hand instead: `pnpm changeset:version` then `pnpm changeset:publish`.

**Docs on Vercel.** The site and the registry live at `https://uiness.vercel.app`, with the registry at `/r/<name>.json`, which is the URL the install pages show. The Vercel project uses `apps/docs` as its root directory: Vercel installs the workspace and runs the docs' own `build` script, which builds the registry too and writes the Markdown pages, `llms.txt` and `llms-full.txt` next to the site, and `apps/docs/vercel.json` adds the rewrite that sends every route to the single page app (registry JSON, `/api`, Markdown and text files are left out of it, so a missing one is a real 404) and their headers. The MCP server is the Vercel Function in `apps/docs/api/mcp.js`, which reads those same files from its own deployment; after a build, `pnpm --filter docs mcp:smoke` serves `dist/` with the function and drives it with an MCP client. Each pull request gets a preview deployment.

**GitHub Pages, for old links and installs.** The `Docs` workflow no longer publishes the docs to `https://matias-obezzi.github.io/uiness/`. It publishes a small site built by `pnpm --filter docs pages:redirect`: the registry JSON, so projects whose `components.json` points at the old registry keep installing, and a page that sends every other path to the same page on uiness.vercel.app. Once nobody uses the old registry URL, delete `.github/workflows/pages.yml` and turn Pages off.

If the GitHub handle or repo name differ from `Matias-Obezzi/uiness`, update `apps/docs/src/lib/site.ts`, `packages/ui/registry.json` and the `repository` fields of the packages.

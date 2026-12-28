<div align="center">

<img src="../../assets/logo.png" alt="" width="80" height="80" />

# @uiness/ui

*A component registry you actually own.*

![72 Items](https://img.shields.io/badge/registry-72_items-09090b?style=flat-square)
![React 19](https://img.shields.io/badge/React-19-09090b?style=flat-square&logo=react)
![Tailwind v4](https://img.shields.io/badge/Tailwind-v4-09090b?style=flat-square&logo=tailwindcss)
![Radix](https://img.shields.io/badge/primitives-Radix-09090b?style=flat-square)
![shadcn CLI](https://img.shields.io/badge/CLI-shadcn-09090b?style=flat-square)

**68 components · you own the code · mixes with shadcn/ui · no animation, date or drag library**

Radix primitives styled with Tailwind v4, installed with the shadcn CLI. The code lands in your repo, so you own it and can change it. The theme uses the same CSS variable names as shadcn/ui, so uiness and shadcn components live together in one project without extra work. The motion pieces run on CSS and the Web Animations API, and the calendar does its own date math, so neither one pulls in a library.

[Documentation](https://uiness.vercel.app) · [Repository](https://github.com/Matias-Obezzi/uiness) · [Issues](https://github.com/Matias-Obezzi/uiness/issues)

</div>

## Install

Point the shadcn CLI at the registry once, in `components.json`:

```json
{
  "registries": {
    "@uiness": "https://uiness.vercel.app/r/{name}.json"
  }
}
```

Then add what you need:

```bash
npx shadcn@latest add @uiness/theme @uiness/button @uiness/dialog
npx shadcn@latest add @uiness/island @uiness/image
```

Until the docs site is live, build the registry locally and add from the files:

```bash
pnpm --filter @uiness/ui build     # writes public/r/*.json
npx shadcn@latest add ./packages/ui/public/r/button.json
```

## AI and MCP

Agents can use the registry through the MCP server at `https://uiness.vercel.app/api/mcp`, the Markdown docs (`/llms.txt`, `/llms-full.txt`, or `.md` after any page address) the agent skills (`npx shadcn@latest add @uiness/uiness-skill`, plus `uiness-page-skill`, `uiness-design-review-skill`, `uiness-motion-skill`, `uiness-refine-skill` and `uiness-taste-skill`, and a `design-md` template) and the [prompts](https://uiness.vercel.app/docs/prompts). Client setup: [AI and MCP](https://uiness.vercel.app/docs/ai).

## What is in the registry

| Item | Notes |
| --- | --- |
| `theme` | CSS variables for light and dark, radius 0.75rem, a layer scale (`--z-*`), motion durations and easings (`--duration-*`, `ease-*`) and a type scale (`text-display` to `text-eyebrow`). Expects `tw-animate-css` imported in your globals. |
| `utils` | `cn()` on top of clsx and tailwind-merge. |
| `button`, `badge`, `card`, `input`, `textarea`, `label`, `checkbox`, `switch`, `separator` | Form and layout basics. |
| `select`, `combobox` | Pick from a list; the combobox searches. |
| `form` | Field wiring: ids, `aria-describedby`, `aria-invalid`, error messages. |
| `radio-group`, `slider`, `toggle`, `toggle-group`, `input-otp` | The rest of the form controls. |
| `native-select`, `input-group` | The browser's own select styled like the other fields, and an input with icons, text or buttons inside its border. |
| `questionnaire` | A survey or onboarding flow, one question at a time: required checks, letter shortcuts, skips, conditional questions and progress. |
| `aspect-ratio`, `item` | A box that keeps its shape on the CSS `aspect-ratio` property, and a row of media, text and actions. |
| `liquid-glass` | A glass surface that frosts and bends what is behind it (bending in Chromium, frosted elsewhere), opaque under reduced transparency or more contrast. |
| `rating`, `scrub-input`, `shortcut-recorder`, `histogram-slider`, `morph-select` | A star rating with half steps, a number you change by dragging its label, a field that records a key combination, a range slider over a histogram of the data, and a select whose trigger grows into the list. |
| `sankey-chart`, `radar-chart`, `funnel-chart`, `treemap-chart`, `radial-bar-chart` | More charts on `chart`: flows with the hovered path lit, shared axes with a hovered-axis headline, conversion between stages, parts of a whole, and named rings. |
| `area-chart`, `scatter-chart`, `candlestick-chart`, `gantt-chart` | Filled areas (overlapping, stacked or as shares of 100%), points or bubbles with a trend line, price candles with volume, and tasks on a timeline with dependency arrows. |
| `event-calendar`, `cron-input` | A month and week calendar of events, and a schedule built from plain pickers with its cron expression, a sentence and the next runs. |
| `streaming-markdown`, `reasoning`, `attachments` | Model output rendered as it streams without half-written syntax, the timed thinking block that folds when done, and file chips with upload progress. |
| `audio-player`, `image-cropper` | A player whose seek bar is the waveform, and a crop box with aspect lock, zoom and a round mask. |
| `emoji-picker`, `reaction-bar` | A searchable emoji grid with skin tones and recents, and the reactions under a message. |
| `zoom-pan`, `node-graph`, `virtual-list` | An infinite canvas with a minimap, a small flow diagram on it, and long lists that draw only the rows on screen. |
| `cover-flow`, `text-path`, `stagger-grid` | A 3D carousel, text along a curve, and grid cells that appear in rings from a corner or a click. |
| `mesh-gradient`, `light-rays`, `glass-card` | A WebGL mesh of drifting colors with grain, god rays with floating dust, and frosted glass with grain, a rim, a pointer highlight and a solid fallback when less transparency is asked for. |
| `gradient-surface` | A gradient shape (linear, radial, mesh or ribbon) in the theme colors with a texture laid in: grain, halftone, dither, pixel, fluted glass, smoke, silk, liquid metal or thread. One shared WebGL context, a canvas fallback and PNG export. |
| `ascii-image`, `pixel-image`, `holo-card` | An image or video as live ASCII art with a lens to the real picture, an image that sharpens from big pixels, and a holographic foil card. |
| `zoom-parallax`, `horizontal-scroll`, `image-trail`, `variable-text`, `infinite-grid` | A collage that zooms to fill the screen on scroll, panels that move sideways as the page scrolls, images left behind the pointer, letters that swell toward the pointer, and an endless wall of tiles to drag. |
| `heatmap-chart`, `waterfall-chart`, `sunburst-chart` | A grid of values by two categories, a running total built up from gains and losses, and nested parts of a whole as rings you can drill into. |
| `live-cursors`, `presence`, `share-dialog` | Collaboration pieces: other people's pointers with names, who is here with typing dots, and a share dialog with invites, roles and a link. |
| `code-editor`, `qr-scanner`, `shortcuts-dialog` | A small code editor with line numbers and highlighting, a QR and barcode reader for the camera or an uploaded image on `BarcodeDetector`, and a searchable list of keyboard shortcuts on `?`. |
| `gooey-menu`, `sticker-peel`, `marquee-3d`, `hover-image-list` | A menu whose items melt out of one button, a sticker that peels on hover or drag, a tilted wall of moving tiles, and a list of names with a picture that follows the pointer. |
| `poll`, `nps-survey`, `flashcards` | A poll with animated result bars, a 0 to 10 score with a follow-up question, and a study deck that flips, takes a self grade and brings missed cards back. |
| `mask-input`, `transfer-list`, `cascader` | A field that formats as you type from a pattern, two searchable lists to move items between, and nested options picked column by column. |
| `spreadsheet`, `log-viewer` | Editable cells with formulas, range selection and TSV copy and paste; streaming logs with level filters, search and follow-tail on `virtual-list`. |
| `whiteboard`, `mind-map` | A sketch board with pen, shapes, text, undo and PNG or SVG export, and ideas branching both ways from a center, edited from the keyboard. Both on `zoom-pan`. |
| `timer`, `stopwatch`, `world-clock` | A countdown in a draining ring, a stopwatch with laps and keyboard shortcuts, and clocks for time zones with a scrubber that moves them all. Both counters keep the right time in background tabs. |
| `bottom-sheet`, `speed-dial`, `pull-to-refresh` | Phone patterns: a sheet with snap points and flicks, a floating button that opens labelled actions, and pull down to refresh by touch or mouse. |
| `bullet-chart`, `waffle-chart`, `chord-chart`, `network-graph` | A value against its target and bands, shares as 100 squares, flows between groups around a circle, and a force laid out graph you can drag. |
| `masonry`, `elastic-slider`, `jelly-button`, `scroll-velocity-text` | Items packed in columns that glide when they change, a slider that stretches past its ends, a button that squishes on press, and a heading that skews with the scroll speed. |
| `svg-draw`, `motion-path` | Strokes of any SVG drawn like a pen on mount, in view or with the scroll, and anything moved along an SVG path with CSS `offset-path`, timed or by progress. |
| `easing-editor`, `motion-timeline`, `animation-scrubber` | Motion tools: a bezier and spring editor that gives CSS `cubic-bezier()` or `linear()` with a live preview, a keyframe timeline with a playhead, snapping and zoom, and a bar that pauses, slows and scrubs every animation inside it. |
| `transform-box`, `gif-recorder` | A frame to move, resize and rotate any element by handles or keys, and a canvas recorded to an animated GIF in the browser on `gifenc`. |
| `decision-inbox`, `change-summary` | Agent pieces: a queue of decisions to triage by keyboard with undo, and the summary at the end of a run with stats, grouped changes, accept and revert. |
| `agent-tree`, `context-map` | An agent and its sub-agents as a keyboard tree with status, time and cost, and what fills a context window as a treemap sized by tokens. |
| `agent-handoff`, `tool-call-card`, `thinking-loader` | One agent handing work to another with what travels along, one tool call with its arguments and result folded, and a ray spinner with shimmering phrases. |
| `image-fan`, `foldout`, `fit-text` | Editorial pieces: photos that fan into an arc, panels folded like paper that open into a panorama, and a heading whose lines each fill the width. |
| `aperture-reveal`, `reveal-button` | Content shown through a growing iris, window or blinds, and a button whose label splices, drops or irises into a second one. |
| `query-builder` | A visual filter builder: typed fields, operators by type, nested and/or groups, as a panel or a bar of chips, with `toPredicate` and `toText` helpers. |
| `gradient-picker`, `color-palette` | Design tools: a linear, radial or conic gradient editor with stops and an interpolation space, and palettes from a base color with harmonies, a tonal scale, a WCAG contrast check and exports. |
| `audio-visualizer`, `camera-capture` | Live audio as bars, a wave, an oscilloscope, radial bars or dots, and photos and short clips from the camera with a timer, a grid and filters. |
| `order-tracker`, `review-summary` | Commerce pieces: a parcel's stages, delivery window, problems and route map, and product reviews with a histogram that filters, aspect scores, photos and votes. |
| `word-cloud`, `org-chart` | Words sized by weight in a spiral with no overlaps, and people in a top-down tree with folding, search and pan and zoom. |
| `social-proof` | Recent activity popups that slide in at a corner one at a time, with a per-visit cap. |
| `qr-code` | A QR code as SVG with its own encoder, no dependency: round dots, a center logo and a ripple on mount. |
| `dissolve`, `dot-matrix-loader`, `glow-border` | Text that drifts off word by word and elements that turn to dust, a grid of dots pulsing while something loads, and an iridescent light orbiting a border while an agent works. |
| `voice-orb`, `generation-placeholder`, `agent-metro-map`, `trace-waterfall` | Agent pieces: an orb that reacts to the voice, an image slot that resolves out of noise, multi-agent work as a metro map, and a run's spans as a waterfall. |
| `cookie-consent`, `onboarding-checklist` | A consent banner with preferences that remembers a versioned choice, and a get started checklist with progress. |
| `sound-toggle` | Turns interface sounds from `@uiness/sound` on and off. Sound is off until visitors opt in. |
| `menubar`, `navigation-menu` | Desktop style File, Edit, View menus, and site header links whose panels slide in a viewport that resizes to fit. |
| `split-button`, `button-group`, `expanding-button-group`, `copy-button` | Buttons that do more: a main action with a menu, a joined row with a gliding highlight, icons that grow to show their label, a copy with instant confirmation. |
| `hold-to-confirm`, `confirm-morph` | Confirmation without a dialog: press and hold, or "Are you sure?" in place with a spinner, a result and Undo. |
| `segmented-control`, `theme-switch`, `kbd` | A sliding pick between a few views, a light and dark switch that sweeps the page with the View Transitions API, and platform aware key caps. |
| `dialog`, `drawer`, `dropdown-menu`, `tooltip`, `popover` | Overlays on Radix, animated with tw-animate-css. |
| `alert-dialog` | A dialog that asks for a decision, plus `confirm()`, an awaitable version of it rendered by one `<Confirmer />`. |
| `context-menu` | Right click menus declared once by name on a provider, picked per element with `useContextMenu`, extended or replaced where needed. Also opens from the keyboard and on a long press. |
| `tour` | Guided tours declared once by name on a provider and started from anywhere with `useTour`: a spotlight around each target, a card that flips to fit, steps filtered with `when`. |
| `chat-thread`, `comment-thread`, `notification-center` | Conversation pieces from plain data: a chat with grouped messages, reactions, read receipts, typing and a composer; comments with replies, mentions, edits and resolve; a bell that opens notifications in tabs, grouped by day. |
| `rich-text-editor` | A lightweight `contenteditable` editor with no dependencies: Markdown shortcuts, a selection toolbar, a slash menu, its own undo history, sanitized pastes, and HTML and Markdown out. |
| `navbar` | Bar that becomes a menu or a bottom tab bar on phones. |
| `command` | Command palette with fuzzy search, plus `useCommandShortcut`. |
| `scroll-area` | Scrollable region with themed bars. |
| `spotlight`, `aurora`, `meteors`, `pattern`, `sparkles`, `sonar`, `retro-grid`, `orbit` | Animated backgrounds. |
| `text-generate`, `typewriter`, `flip-words`, `shimmer`, `number-ticker`, `gradient-text`, `scramble-text`, `odometer`, `text-reveal` | Animated text. |
| `reveal`, `tilt-card`, `marquee`, `moving-border`, `animated-tooltip`, `hover-highlight`, `compare`, `tracing-beam` | Motion pieces on CSS and the Web Animations API, no animation library. |
| `magnetic`, `ripple`, `dock`, `flip-card`, `confetti` | Things that answer the pointer: pulled towards it, inked on press, magnified, flipped, celebrated. |
| `animated-list`, `card-stack`, `velocity-marquee`, `terminal` | Sequences: a feed that fills itself, a stack that cycles, rows that follow the scroll speed, a terminal that types. |
| `parallax-grid`, `sticky-scroll`, `timeline` | Scroll-linked pieces on `@uiness/scroll`. |
| `path-morph`, `link-preview` | SVG morphing and hover previews. |
| `bento-grid`, `sidebar`, `calendar`, `date-picker` | Layout and date picking, no date library. |
| `sortable`, `kanban`, `reorderable-grid`, `draggable` | Drag and drop on `@uiness/dnd`, every one of them also operable from the keyboard. |
| `dropzone` | Files dropped in from the desktop, checked by type, size and count. Native HTML drag and drop, no package behind it. |
| `use-in-view`, `use-reduced-motion` | Hooks the motion pieces share, installed into `hooks/`. |
| `accordion`, `collapsible` | Same API as shadcn/ui, but closed content stays in the page with `hidden="until-found"`: search engines index it and find in page opens it. Built on `use-until-found`. |
| `table` | Same pieces as shadcn/ui, with its own border, sideways scroll, selected rows and an optional sticky header. |
| `alert`, `spinner`, `tabs`, `avatar`, `progress`, `skeleton` | Feedback and layout pieces. |
| `chart` | The shadcn/ui chart API on recharts (`ChartContainer`, `ChartTooltipContent`, `ChartLegendContent`, `ChartConfig`), styled with the theme. Installs over an existing shadcn `chart.tsx` without changing a screen. |
| `bar-chart`, `line-chart` | Ready-made charts on `chart`, from a list of series: grouped or stacked bars, straight or smooth lines with area and gaps. Dates in the reader's locale, legend toggles, keyboard reading and an empty state. |
| `donut-chart` | Parts of a whole as a ring on `chart`, with the total or the hovered slice rolling in the centre and legend toggles. |
| `metric-card`, `sparkline`, `gauge`, `usage-meter`, `activity-heatmap` | Data display without recharts: a KPI with its delta, a word sized trend, a value against a range, an allowance split by what uses it, and a year of days. Colors from `--chart-1` to `--chart-5`, states in words as well as color, keyboard reading. |
| `data-table` | A ready-made table on `table`: typed columns, multi column sort, search and faceted filters, selection, pages. No table library. |
| `json-viewer`, `code-block` | A JSON tree with search, paging and copy value or path; code with line numbers, marked lines, wrap, copy and any highlighter's output. |
| `avatar-group`, `billing-toggle`, `text-morph` | Overlapping avatars with a +N list; a monthly and yearly switch with a rolling `Price`; a label that morphs letter by letter. |
| `carousel` | Horizontal run of items of any width and any content, on CSS scroll snapping. |
| `gallery` | Image grid with a full screen lightbox that flies from the thumbnail. Also exports `Lightbox`. |
| `island` | `<Island />` wired to the theme tokens, re-exports the `@uiness/island` API. |
| `image` | `<Image />` with theme defaults, re-exports the `@uiness/image` variants and hook. |
| `fx` | `<Fx />` canvas effects with theme defaults, re-exports every `@uiness/fx` effect. |
| `toast` | `<Toaster />` wired to the theme tokens, re-exports `toast()` from `@uiness/toast`. |
| `choreo` | `<Choreo />` that animates a whole site from its DOM, skipping the registry components that animate themselves. Re-exports `@uiness/choreo`. |
| `map` | `<Map />`, `<MapMarker />`, `<MapPopup />` and `<MapZoomControl />` on the theme tokens, tiles tinted to the theme in light and dark mode (`themed={false}` for the original tiles), re-exports the `@uiness/map` providers, engines and `useMap`. |
| `uiness-skill` | An agent skill, installed to `.claude/skills/uiness/SKILL.md`: how to install items, where to look up their APIs, and the conventions to keep. |
| `uiness-page-skill`, `uiness-design-review-skill`, `uiness-motion-skill`, `uiness-refine-skill`, `uiness-taste-skill` | Skills for specific jobs: planning a whole page from its content, reviewing a UI for the template look, adding motion with the right piece and timing, changing how a screen feels on request, and keeping the project's taste in `DESIGN.md`. |
| `design-md` | A `DESIGN.md` template for the project root: product, direction, rules, words and a log of corrections for agents to read. |
| `direction-editorial` … `direction-playful` | Ten directions: whole looks with light and dark colors, a radius, a heading, body and mono font pairing and a motion level. Editorial, Swiss, Terminal, Paper, Brutal, Soft, Utility, Luxe, Civic and Playful. |

### Blocks

Whole page sections built from the items above, installed into `components/` to be edited. Every category has at least five variants, from `hero-01` to `hero-07`, `pricing-01` to `pricing-05` and `navbar-01` to `navbar-05`. Marketing: hero, logos, features, stats, pricing, testimonials, faq, cta, footer, newsletter, waitlist, integrations, comparison, contact, team, blog, changelog, global, page-header, not-found, roadmap, careers, process, event and docs. Application: auth, dashboard, settings, notifications, command-palette, file-upload, files, mail, ai-chat, checkout, invoice, onboarding, product, chat, calendar, projects, search, profile, editor, status, crm and learning. Gaming: shop, battle-pass, leaderboard, player and patch-notes. Templates are whole pages made from blocks, each in a direction: `template-devtool`, `template-studio`, `template-store`, `template-dashboard`, `template-event` and `template-agent`. Each takes its copy through props and lays itself out with container queries, by the width of its container.

Components import the unified `radix-ui` package and mark themselves `'use client'` where they hold state, so they work in Next.js App Router out of the box.

## Development

Sources live in `registry/`. Every component has a live demo in the docs site under `apps/docs`.

`registry/registry.test.ts` guards the registry itself: unique names, every file present on disk, local dependencies namespaced with `@uiness/`, no dangling dependencies, and every `@/` import declared as a dependency. It runs with the rest of the tests.

```bash
pnpm --filter @uiness/ui test
pnpm --filter @uiness/ui build
```

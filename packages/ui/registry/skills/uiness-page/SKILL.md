---
name: uiness-page
description: Use when asked to build a whole page or screen with uiness (a landing page, pricing, dashboard, settings, an AI chat or agent app, docs, a portfolio, a product page, an event, a changelog or roadmap), or to put uiness blocks together into a page. Plans the page from its content before picking blocks, so it does not come out as the generic AI template.
---

# Build a page with uiness

Pages assembled from blocks drift toward the same template: a gradient headline with a small label above it, three cards with icons, a row of logos, testimonials, pricing and a signup at the end. Plan from the content first, then pick the pieces. The `uiness` skill has the conventions for writing the code (theme tokens, `cn()`, labels, accessibility); this one decides what goes on the page.

## 1. Ask before you build

If the project has a `DESIGN.md`, read it first: its direction, rules and words come before anything below. If it has no direction yet, pick one with the user (a uiness direction such as `direction-editorial` or `direction-utility`, listed at `https://uiness.vercel.app/docs/directions.md`) before building, and write it down.

When a uiness template is close to the page asked for (`template-devtool`, `template-studio`, `template-store`, `template-dashboard`, `template-event`, `template-agent`), start from it and replace its content instead of assembling from scratch.

Answer these four, from what the user gave you. Ask for whatever is missing instead of filling it in:

1. **Who opens this page, and what do they need to decide or do?** That picks the first thing on the screen.
2. **What has to be proven, and with what?** A real screenshot, a number with its source, a table, a quote from a real person, the product working.
3. **Which two or three pieces fit that content?** Search the registry by what they do (MCP `search_items`, or `https://uiness.vercel.app/llms.txt`) and read each item before using it (`get_item`, or add `.md` to its docs page). Never guess props.
4. **What should not be on it?** Say it in the plan: habits fill every gap left open.

Write the plan as a short list of sections, each with the content it shows and the item that shows it, before writing code.

## 2. Rules for every page

- Blocks take their words through props. Pass the user's copy; do not edit a block's defaults. Block eyebrows are off by default: leave them off unless the line informs (a version, a status, a section of the docs).
- Theme tokens only, one accent: `primary` once per view, for the main action. No purple-to-blue or rainbow gradients, no gradient text, no glow behind a card.
- No section that repeats the one before it. A row of equal cards with an icon on top at most once per page, and only for items that really are parallel. Prefer a list, a table, one wide visual.
- Motion only where it explains something or answers the pointer. Forms, tables and dashboards stay still.
- Real copy. No "Unlock", "seamless", "supercharge", no lorem ipsum, no stats without a source, no logo wall of customers the user did not name, no form that sends nothing.
- Done means checked at 360px wide: nothing past the edge, nothing on top of something else, the main action reachable.

## 3. By kind of page

Use the line that matches, then adapt it to the content. Full prompts for each are at `https://uiness.vercel.app/docs/prompts.md`.

- **Landing for a developer tool.** Lead with the product doing the thing: `terminal`, `code-block`, `code-comparison`, or a screenshot in `safari` or `macbook`. Proof with `number-ticker` or `metric-card` only when the numbers are real. How it works as a list or a `process` block. One section only this product could have (`log-viewer`, `diff-review`, `json-viewer`). End with the install command and a docs link, not a newsletter.
- **Pricing.** A `pricing` block, `billing-toggle` when there is a yearly price, `primary` on the one plan most people should pick. Under it a full comparison (`comparison` block or `data-table`). A small calculator with `slider` or `number-field` for usage pricing. Real questions in an `faq` block.
- **Dashboard.** Start from the two or three questions the person has each morning; the most important answer gets the most space. `metric-card` with `sparkline`, `area-chart` or `bar-chart`, `data-table` for things to act on, `usage-meter` for limits. `sidebar`, a `page-header` block with `date-range-picker`. `skeleton` and `empty-state` for every panel. No motion on load.
- **Settings.** A `settings` block. Rows of label, help and control, not a card per setting: `switch`, `radio-cards`, `select`, `tag-input`, `password-field` with `copy-button`. `save-button` per section, `alert-dialog` or `hold-to-confirm` for destructive actions with the consequence written out. Members in a `data-table`, invites through `share-dialog`.
- **AI chat or agent app.** `chat-thread`, `prompt-input` with `attachments` and `model-selector`. Show the work instead of a spinner: `thinking-loader`, `reasoning`, `tool-call-card`, `agent-steps`, `tool-approval`, `agent-tree` for subagents, `context-meter` and `context-map`. `streaming-markdown` and `citations` for answers. No glowing orb, no sparkle icon on every button.
- **Docs or help center.** A `docs` block, search on Cmd+K with `command` or `spotlight`, `code-block`, `stepper`, `table`, `alert` sparingly, `breadcrumb`, previous and next links. The section name above the title is a fine eyebrow here.
- **Studio or portfolio.** Type does the work: `fit-text`. Work as `hover-image-list` or `masonry` of real images, `image-fan` or `contact-sheet` for a set. One or two moments move (`aperture-reveal`, `reveal`, `reveal-button`); nothing else does. Contact as an email and links.
- **Store product page.** A `product` block, variants with `toggle-group` or `radio-cards`, `number-field`, `cart-button`. Details in an `accordion`, reviews with `review-summary` and `rating`. No countdown, no fake "12 people are viewing this".
- **Event.** An `event` block with date, place and tickets above the fold. Schedule as `timeline` or `table`, `timezone-planner` for remote audiences, `seat-map` if seats are chosen, `map` for the venue. Real speakers only.
- **Changelog and roadmap.** A `changelog` block, newest first, changes grouped as new, improved and fixed; the version is the eyebrow. A `roadmap` block in planned, in progress, done, each item saying the problem it solves.

## 4. Before calling it done

Run the `uiness-design-review` checklist on the result if that skill is installed, look at the page at 360px, and tell the user in a few lines what each section shows and what you still need from them (copy, numbers, images).

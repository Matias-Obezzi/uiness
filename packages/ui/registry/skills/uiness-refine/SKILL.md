---
name: uiness-refine
description: Use when asked to adjust the feel of an existing screen built with React and Tailwind or uiness, in words like bolder, quieter, calmer, denser, more spacious, simpler, more polished, more premium, more playful, more serious, "make it pop" or "tone it down". Turns each word into specific, limited changes to type, color, space, surfaces and motion, keeping content and behavior.
---

# Refine a screen

Feel words are vague, so agents answer them with the same moves: a gradient for "bolder", more blur for "premium", bounce for "playful". Each verb below is a short list of real changes. Apply the one asked for, change only presentation, and keep content, structure and behavior as they are.

Before you start, read `DESIGN.md` if the project has one: a verb never overrides its rules. Use theme tokens and the theme's type scale; never introduce raw colors.

## The verbs

- **Bolder.** Bigger contrast in the type scale (larger display size, heavier heading weight), one decisive accent use on the main action, larger or full-bleed key visual, fewer competing elements. Not: gradients, glows, more colors, all caps everywhere. If the page already has a gradient, give it texture (`gradient-surface`) instead of more color.
- **Quieter.** Remove decoration before anything else: shadows, colored backgrounds, borders that separate nothing, badges. One weight step lighter on headings, muted foreground for secondary text, accent only on the main action. Not: lower contrast on body text.
- **Calmer.** Remove motion that is not feedback, stop loops and autoplay, slow what stays to `--duration-slow`, fewer simultaneous changes. Fewer colors on screen at once. More space between groups.
- **Denser.** For tools and dashboards: smaller row heights, tighter padding (one step on the spacing scale), compact table and list variants, more on screen without scrolling, smaller body size where it stays readable (never below 13px). Keep touch targets 44px on coarse pointers.
- **More spacious.** One or two steps more padding and gap between groups (not inside them), shorter line length for text (about 65 characters), fewer items per row.
- **Simpler (distill).** Remove one section, merge two that say the same, cut copy by a third, show one primary action per view and move the rest into a menu. Remove options nobody uses.
- **More polished.** Align everything to one grid, make spacing consistent (same gap for same-level groups), fix optical alignment of icons with text, consistent radii, focus rings and hover states on every control, loading and empty states, no layout shift when content loads, text that wraps well (`text-balance` on headings, `text-pretty` on paragraphs).
- **More premium.** Restraint, not effects: fewer elements, more space, a refined type pairing (serif display or a well-set grotesk), one accent at low frequency, real photography, precise details. Not: gold gradients, glassmorphism, dark mode by default.
- **More playful.** Rounder radii, a brighter accent used in one or two places, a friendlier type pairing, illustrations or real photos with people, motion on feedback with `--easing-spring`. Not: bounce on everything, emoji as icons, rainbow gradients.
- **More serious.** Square up radii a step, neutral base, plain sans or serif type, no motion beyond feedback, copy that states facts and numbers.

## How to apply one

1. Name in one line the three to six changes you will make for the verb, tied to what is on the screen.
2. Make them, presentation only.
3. Check the result at 360px and in dark mode.
4. Report what changed in a short list. If the user asked for two opposite verbs at once (denser and more spacious), ask which part of the screen each applies to.

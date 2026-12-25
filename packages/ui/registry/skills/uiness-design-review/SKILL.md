---
name: uiness-design-review
description: Use when asked to review, polish or de-template a React and Tailwind UI, when a page "looks generic", "looks AI-made" or "looks like every other site", or after building a page with uiness. Finds the patterns that make generated interfaces look alike and replaces them with theme tokens and uiness pieces, keeping the content.
---

# Review a UI for the template look

Generated pages share a handful of habits. This review finds them in the code and fixes them, keeping the content and whatever structure works. It changes only what is generic; it does not redesign the page.

## 1. Search the code

Search the files of the page for each pattern. Each hit is a candidate, not an automatic change: keep what carries meaning.

| Look for | Pattern to search | Usually means |
| --- | --- | --- |
| Gradient text | `bg-clip-text` with `text-transparent` | Headline styled to look designed. |
| Decorative gradients | `bg-gradient-to-`, `bg-linear-to-`, `from-purple`, `from-violet`, `from-indigo`, `to-pink`, `to-cyan`, `via-` | Brand color replaced by the default AI palette. |
| Raw colors | `#` hex in classes, `bg-white`, `bg-black`, `text-gray-`, `text-slate-`, `text-zinc-`, `-purple-`, `-violet-` | Breaks dark mode and custom themes. |
| Glows | `blur-3xl` or `blur-2xl` on a colored absolute element, `shadow-[0_0_`, `drop-shadow-[0_0_` | Light behind a card or heading, for no reason. |
| Eyebrows | `uppercase` with `tracking-wide`, `tracking-wider` or `tracking-widest` on a short line above a heading, `eyebrow=` props | A label above every heading. |
| Card rows | `grid-cols-3` or `md:grid-cols-3` of cards each starting with an icon in a rounded tile | Three features, said the same way, again. |
| Motion everywhere | `animate-` on sections, `fade-in`, `fade-up`, `slide-in-from-bottom`, `whileInView`, `hover:scale-`, `hover:-translate-y` | Every section moves; nothing means anything. |
| Filler copy | "seamless", "unlock", "supercharge", "next-level", "revolutionize", "effortless", "empower", "elevate", "Lorem ipsum" | Words that could be on any product. |
| Fake proof | Stats with no source, "Trusted by" logos, five-star testimonials with made-up names, "+10k users" | Claims the user did not give you. |
| Dead forms | Signup or contact forms with no `action` or handler | Looks finished, does nothing. |

## 2. Fix what you found

- **Gradient text, gradients, glows:** use theme tokens. Headlines in `text-foreground`, one accent with `primary` for the main action, `bg-muted` or `bg-card` for surfaces. A background that has a job (a hero image, a glass panel over a scene) can stay; decoration goes.
- **Raw colors:** map each one to its token (`bg-background`, `text-muted-foreground`, `border`, `bg-primary`, `--chart-1` to `--chart-5` for data).
- **Eyebrows:** remove them, unless the line says something specific (a version, a date, a status, the section of the docs). With uiness blocks, drop the `eyebrow` prop: it is off by default.
- **Card rows:** turn them into what the content is. A list with short bold leads, a table for things to compare, one wide visual with captions, or merge them into fewer, more specific claims. Keep a grid only for items that are really parallel (plans, team members, products).
- **Motion:** remove entrance animations and hover scaling. Keep motion that explains (a step-by-step reveal of how the product works), answers the pointer on something clickable, or shows a change of state. Anything that stays must respect `prefers-reduced-motion`.
- **Filler copy:** rewrite with the specific claim, the number and its source, or what the user actually gets. When you do not know it, leave a clear `[placeholder]` and list it for the user instead of inventing it.
- **Fake proof:** remove it, or ask the user for the real thing.
- **Dead forms:** wire them to what the user names, or remove them and list it.

## 3. Check the rhythm

Read the page top to bottom and name each section in two or three words. If two neighbors read the same ("three cards", "three cards"), change one of them. If every section is centered text over a grid, give one of them a different shape: a split with an image, a full-width table, a single quote, a list.

## 4. Check it on a phone

Look at the page at 360px wide, with touch emulation if you can. Nothing past the edge (no horizontal scroll), nothing painted on top of something else, buttons at least 44px tall to the finger, text readable without zooming.

## 5. Report

End with a short list: what you changed and why, one line each, then the placeholders and questions the user has to answer. Do not claim a fix you did not check.

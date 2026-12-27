---
name: uiness-motion
description: Use when adding animation, transitions, scroll or pointer effects to a React UI built with uiness, when choosing between the uiness motion pieces (text, scroll, pointer, backgrounds, cards and effects), or when a UI feels either static or overanimated. Decides whether something should move, picks the piece, and keeps timing on the theme tokens and reduced motion respected.
---

# Motion with uiness

Motion is the fastest way to make a page look generated: everything fades up, every card lifts on hover, a marquee runs for no reason. Decide first whether something should move at all, then use the piece that already exists instead of writing a new animation.

## 1. Should it move?

Move something only for one of these reasons:

- **It explains.** A sequence that shows how the product works, a diagram drawn in order, a number that counts to show scale.
- **It answers the person.** Feedback on press, hover on something clickable, a drag that follows the finger, a state that changes (saved, copied, sent).
- **It keeps place.** A transition between two views that shows where the new one came from, an item that moves to where it was dropped.
- **It is the content.** An editorial moment on a portfolio or launch page: one or two per page.

Do not move: whole sections on entrance, every card on hover, anything in a dashboard, table or form beyond feedback, text while it is being read, anything that loops in the corner of the eye.

## 2. Pick the piece

Search the registry before writing an animation (MCP `search_items`, or the Motion section of `https://uiness.vercel.app/llms.txt`), and read the item's API before using it. The main groups:

- **Text:** `fit-text`, `text-reveal`, `split-text`, `number-ticker`, `odometer`, `typewriter`, `text-generate`, `scramble-text`, `roll-text`, `text-morph`, `shimmer`, `text-highlighter`, `variable-text`, `spoiler-text`.
- **Scroll:** `reveal`, `aperture-reveal`, `sticky-scroll`, `stack-scroll`, `horizontal-scroll`, `zoom-parallax`, `scroll-progress`, `tracing-beam`, `timeline`, `marquee`, `velocity-marquee`.
- **Pointer:** `magnetic`, `tilt-card`, `hover-highlight`, `hover-image-list`, `lens`, `link-preview`, `animated-tooltip`, `dock`, `ripple`, `reveal-button`, `proximity-glow`, `scratch-reveal`.
- **Cards and effects:** `image-fan`, `foldout`, `card-stack`, `flip-card`, `cover-flow`, `compare`, `animated-beam`, `animated-list`, `svg-draw`, `motion-path`, `path-morph`, `confetti`, `terminal`, `stagger-grid`, `dissolve`.
- **Backgrounds:** `mesh-gradient`, `noise-texture`, `dot-field`, `flow-field`, `topo-background`, `halftone-background`, `light-rays`, `retro-grid`. One per page at most, behind content that does not need to be read over it.
- **Feedback:** `save-button`, `copy-button`, `cart-button`, `hold-to-confirm`, `confirm-morph`, `undo-button`, `thinking-loader`, `spinner`, `skeleton`.
- **Packages:** `@uiness/choreo` for sequences, `@uiness/scroll` for scroll-driven values, `@uiness/fx` for one-off effects, view transitions between routes on `/docs/transitions`.

Pick one piece for the moment and use it once or twice. Two motion pieces fighting for attention in the same view is one too many.

## 3. Timing

Use the theme's tokens instead of numbers, so a theme can speed everything up or calm it down:

- Durations: `--duration-instant` (100ms) for presses, `--duration-fast` (150ms) for hovers and small state changes, `--duration-normal` (200ms) for most UI, `--duration-slow` (300ms) for panels and sheets, `--duration-slower` (500ms) for editorial moments.
- Easing: `--easing-standard` for most things, `--easing-emphasized` for things arriving, `--easing-exit` for things leaving, `--easing-sheet` for drawers and sheets, `--easing-spring` for playful feedback.
- In classes: `duration-(--duration-normal,200ms) ease-(--easing-standard,cubic-bezier(0.2,0,0,1))`. In the Web Animations API, read them with `getComputedStyle`.
- Animate `transform` and `opacity`. Avoid animating layout (`width`, `height`, `top`), and never block input while something plays.

## 4. Interaction details

- **Interruptible.** A new input wins over a running animation: a menu closed mid-opening reverses from where it is, it does not finish first. Use CSS transitions (they retarget) or `animation.reverse()` / `commitStyles()` with the Web Animations API, not chained timeouts.
- **No layout shift.** Reserve space for what loads (images with `width` and `height` or `aspect-ratio`, skeletons the size of the content), and animate `transform` instead of size so nothing around it jumps.
- **Gestures follow the finger.** A drag, swipe or sheet moves 1:1 with the pointer while held, then settles with velocity (`--easing-sheet` for sheets). Let the person cancel by moving back. Set `touch-action` so scrolling and the gesture do not fight.
- **Press feedback is instant.** `:active` states within `--duration-instant`, no delay before the response; motion starts on pointer down for things that feel physical.
- **Exits are faster than entrances.** Leaving takes about two thirds of the time arriving does, with `--easing-exit`.
- **Frequent things barely move.** An action used a hundred times a day (a command menu, a toggle) gets the shortest motion or none; a rare moment (a first success) can take longer.

## 5. Reduced motion

Every animation must calm down under `prefers-reduced-motion`. In classes, `motion-reduce:` variants (`motion-reduce:transition-none`, `motion-reduce:animate-none`). In effects and the Web Animations API, `useReducedMotion()` from `@/hooks/use-reduced-motion`: skip to the end state, or swap movement for a short fade. The theme already shortens CSS animations; JavaScript motion is on you. Loops and autoplay also stop when the element is off screen and can be paused.

## 6. Check it

Watch it at normal speed and with reduced motion on. Ask of each moving thing: what does this tell the person that a still page would not? If there is no answer, remove it.

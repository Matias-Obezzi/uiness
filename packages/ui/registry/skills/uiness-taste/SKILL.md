---
name: uiness-taste
description: Use before designing or restyling any screen in a project that has a DESIGN.md, when the user corrects a design choice ("too busy", "not that color", "I don't like the cards"), or when asked to set a design direction, make a moodboard, or keep the UI consistent across sessions. Reads and keeps DESIGN.md, the project's design memory.
---

# Keep the project's taste

Agents forget between sessions, so every new screen drifts back to the generic default. `DESIGN.md` at the project root is the memory: the product, the direction, the rules and every correction. Read it before designing; write to it when you learn something.

## Before designing

1. Read `DESIGN.md`. If it does not exist, offer to create it: `npx shadcn@latest add @uiness/design-md` installs the template, or write it from the questions below.
2. Follow its direction, rules and words over your habits. When a rule conflicts with the request, say so and ask which wins.
3. If a section is still a `[placeholder]`, ask for it before building something that depends on it, instead of guessing.

## Setting a direction (when there is none)

Do the research before the code:

1. Ask what the product is, who uses it and in what situation, and what each screen has to help them do.
2. Ask for three to five references the user likes, sites, products or images, and what they like in each. If they have none, propose three contrasting directions in a few lines each (for example `direction-editorial`, `direction-utility`, `direction-brutal` from uiness, see `https://uiness.vercel.app/docs/directions.md`) and let them pick.
3. Write the result into `DESIGN.md`: three words for the feel, what it is not, theme, type, density, motion, references.
4. Build one screen with it, show it, and adjust the file from the feedback before building the rest.

## When the user corrects you

Every correction is a rule the project did not have yet:

1. Fix the screen.
2. Add a line under **Corrections** in `DESIGN.md`: the date, what was wrong, what to do instead. Write it so it applies to the next screen, not only this one ("cards in dashboards: flat with a border, no shadow", not "remove the shadow on the revenue card").
3. If the same kind of correction appears twice, promote it to **Rules** and remove the duplicate lines.
4. Tell the user in one line what you added to `DESIGN.md`.

## Keep it short

Merge rules that say the same thing, delete ones the project outgrew, and keep the file readable in a minute. Never put secrets, personal data or anything from another project in it.

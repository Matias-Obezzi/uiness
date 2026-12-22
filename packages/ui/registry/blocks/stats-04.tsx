'use client'

import * as React from 'react'
import { NumberTicker } from '@/components/ui/number-ticker'
import { Reveal } from '@/components/ui/reveal'
import { cn } from '@/lib/utils'

export interface Stats04Chapter {
  value: number
  /** Text before the number, like `$`. */
  prefix?: string
  /** Text after the number, set smaller, like `M` or `%`. */
  suffix?: string
  /** Digits after the decimal point. Default 0. */
  decimals?: number
  /** What the number counts, in a few words. */
  label: string
  /** The story behind the number, a sentence or two. */
  story?: React.ReactNode
}

export interface Stats04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The big outlined figure behind the heading, usually the year. `null` hides it. */
  year?: React.ReactNode
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode
  chapters?: Stats04Chapter[]
}

const defaultChapters: Stats04Chapter[] = [
  {
    value: 2.4,
    suffix: 'M',
    decimals: 1,
    label: 'meetings planned',
    story: 'Up from 900,000 last year. Most of them were shorter than the ones they replaced.',
  },
  {
    value: 318,
    label: 'features shipped',
    story: 'One every working day, plus a few on weekends we promise not to talk about.',
  },
  {
    value: 41,
    suffix: '%',
    label: 'less time in status meetings',
    story: 'Measured across teams that switched in January and kept going all year.',
  },
  {
    value: 96,
    label: 'countries with at least one team',
    story: 'From a two-person studio in Montevideo to a newsroom of four thousand in Seoul.',
  },
]

/**
 * A year in review told as an editorial spread: an outlined year behind the heading, then one
 * chapter per figure, each with a numbered rule, a huge number that counts up and the story
 * behind it, revealed as the reader scrolls. The type scales with the container, not the screen.
 */
function Stats04({
  year = '2026',
  eyebrow = 'Year in review',
  title = 'The year in numbers',
  description = 'Twelve months of work by the people who use us every day, in four figures.',
  chapters = defaultChapters,
  className,
  ...props
}: Stats04Props) {
  const headingId = React.useId()
  return (
    <section
      data-slot="block-stats-04"
      aria-labelledby={headingId}
      className={cn('@container relative w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <header className="relative">
          {year && (
            <p
              aria-hidden
              className="pointer-events-none -mb-[0.32em] select-none font-bold text-[min(30cqi,16rem)] text-transparent leading-none tracking-tighter [-webkit-text-stroke:1px_color-mix(in_oklab,var(--foreground)_18%,transparent)]"
            >
              {year}
            </p>
          )}
          <div className="relative max-w-2xl">
            {eyebrow && <p className="mb-3 text-eyebrow text-primary uppercase">{eyebrow}</p>}
            <h2 id={headingId} className="text-balance text-title">
              {title}
            </h2>
            {description && (
              <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
            )}
          </div>
        </header>

        <ol className="mt-16 @3xl:mt-24">
          {chapters.map((chapter, i) => (
            <li key={chapter.label} className="border-t">
              <Reveal
                variant="up"
                amount={0.3}
                className="grid gap-x-8 gap-y-3 py-10 @3xl:grid-cols-12 @3xl:items-end @3xl:py-14"
              >
                <span
                  aria-hidden
                  className="font-mono text-muted-foreground text-xs tabular-nums @3xl:col-span-1 @3xl:self-start"
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
                <p
                  className={cn(
                    'whitespace-nowrap font-semibold text-[min(22cqi,9rem)] tabular-nums leading-[0.85] tracking-tighter @3xl:col-span-7',
                    // Every other chapter leans right, so the spread zigzags down the page.
                    i % 2 === 1 && '@3xl:order-last @3xl:col-span-6 @3xl:text-right',
                  )}
                >
                  {chapter.prefix && (
                    <span className="text-muted-foreground">{chapter.prefix}</span>
                  )}
                  <NumberTicker
                    value={chapter.value}
                    decimals={chapter.decimals ?? 0}
                    duration={1800}
                  />
                  {chapter.suffix && (
                    <span className="text-[0.45em] text-primary tracking-normal">
                      {chapter.suffix}
                    </span>
                  )}
                </p>
                <div
                  className={cn(
                    'max-w-sm @3xl:col-span-4',
                    i % 2 === 1 && '@3xl:col-span-5 @3xl:col-start-2',
                  )}
                >
                  <p className="font-medium text-lg">{chapter.label}</p>
                  {chapter.story && (
                    <p className="mt-2 text-pretty text-muted-foreground">{chapter.story}</p>
                  )}
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export { Stats04 }

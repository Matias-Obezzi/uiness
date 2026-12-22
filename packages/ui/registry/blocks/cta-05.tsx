'use client'

import { ArrowUpRightIcon } from 'lucide-react'
import * as React from 'react'
import { Marquee } from '@/components/ui/marquee'
import { useInView } from '@/hooks/use-in-view'
import { cn } from '@/lib/utils'

export interface Cta05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the headline. `null` hides it. */
  eyebrow?: React.ReactNode | null
  /** The headline, set very large. */
  title?: React.ReactNode
  /** A few words after the title, kept on one line and underlined with a stroke that draws itself in. `null` leaves them out. */
  highlight?: React.ReactNode | null
  /** The line beside the button. `null` hides it. */
  description?: React.ReactNode | null
  /** The round button. `null` hides it. */
  action?: { label: string; href: string } | null
  /** The benefits that scroll along the bottom. An empty list hides the band. */
  benefits?: string[]
}

/**
 * A quiet, editorial last word: an oversized headline whose closing words get a hand drawn
 * underline as it scrolls into view, one line and a big round button whose arrow turns on
 * hover, over a band of benefits that keeps scrolling. With reduced motion the line is simply
 * there and the band stands still.
 */
function Cta05({
  eyebrow = 'One more thing',
  title = 'Make the work',
  highlight = 'people remember.',
  description = 'Everything you need to plan, write and ship, in one calm place. Start today, bring the team tomorrow.',
  action = { label: 'Start now', href: '#' },
  benefits = [
    'Free for small teams',
    'Set up in two minutes',
    'Import from anywhere',
    'Works offline',
    'Cancel any time',
  ],
  className,
  ...props
}: Cta05Props) {
  const headingId = React.useId()
  const heading = React.useRef<HTMLHeadingElement>(null)
  const inView = useInView(heading, { amount: 0.6 })
  return (
    <section
      data-slot="block-cta-05"
      aria-labelledby={headingId}
      className={cn('@container w-full overflow-hidden', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 pt-16 pb-12 @3xl:pt-28 @3xl:pb-16">
        {eyebrow != null && (
          <p className="mb-6 flex items-center gap-3 text-eyebrow text-muted-foreground uppercase">
            <span aria-hidden className="h-px w-10 bg-current" />
            {eyebrow}
          </p>
        )}
        <h2
          ref={heading}
          id={headingId}
          data-in-view={inView}
          className="group/cta-05 max-w-5xl text-balance font-serif text-[clamp(2.5rem,11cqi,8.5rem)] leading-[0.92] tracking-[-0.035em]"
        >
          {title}
          {highlight != null && (
            <>
              {' '}
              <span className="relative inline-block whitespace-nowrap italic">
                {highlight}
                <svg
                  aria-hidden
                  viewBox="0 0 300 20"
                  preserveAspectRatio="none"
                  className="-bottom-[0.12em] pointer-events-none absolute left-0 h-[0.2em] w-full overflow-visible text-primary"
                >
                  <path
                    d="M3 14 C 60 6, 120 4, 180 8 S 270 14, 297 6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="5"
                    strokeLinecap="round"
                    pathLength={1}
                    className="transition-[stroke-dashoffset] delay-150 duration-1000 ease-(--easing-emphasized,ease-out) [stroke-dasharray:1] [stroke-dashoffset:1] group-data-[in-view=true]/cta-05:[stroke-dashoffset:0] motion-reduce:transition-none"
                  />
                </svg>
              </span>
            </>
          )}
        </h2>
        {(description != null || action) && (
          <div className="mt-12 flex flex-col gap-8 @3xl:mt-16 @3xl:flex-row @3xl:items-center @3xl:justify-between">
            {description != null && (
              <p className="max-w-md text-pretty text-lead text-muted-foreground">{description}</p>
            )}
            {action && (
              <a
                href={action.href}
                className="group/action flex size-36 shrink-0 flex-col items-center justify-center gap-2 self-start rounded-full bg-primary p-4 text-center font-medium text-primary-foreground shadow-lg outline-none transition-transform duration-(--duration-normal,200ms) ease-(--easing-emphasized,ease-out) hover:scale-105 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none @3xl:size-44 @3xl:self-auto @3xl:text-lg"
              >
                <ArrowUpRightIcon
                  aria-hidden
                  className="size-7 transition-transform duration-(--duration-normal,200ms) group-hover/action:rotate-45 motion-reduce:transition-none"
                />
                {action.label}
              </a>
            )}
          </div>
        )}
      </div>
      {benefits.length > 0 && (
        <div className="border-y bg-muted/30 py-5">
          {/* The band is a list once for screen readers; the moving copies are hidden from them. */}
          <ul className="sr-only">
            {benefits.map((benefit) => (
              <li key={benefit}>{benefit}</li>
            ))}
          </ul>
          <Marquee aria-hidden duration={30} gap="2.5rem">
            {benefits.map((benefit) => (
              <span
                key={benefit}
                className="flex items-center gap-10 whitespace-nowrap font-serif text-2xl italic @3xl:text-3xl"
              >
                {benefit}
                <span className="text-primary not-italic">✦</span>
              </span>
            ))}
          </Marquee>
        </div>
      )}
    </section>
  )
}

export { Cta05 }

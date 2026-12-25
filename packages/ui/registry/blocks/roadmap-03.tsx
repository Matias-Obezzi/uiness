'use client'

import { ArrowUpRightIcon } from 'lucide-react'
import * as React from 'react'
import { useInView } from '@/hooks/use-in-view'
import { useMotionReady } from '@/hooks/use-motion-ready'
import { cn } from '@/lib/utils'

export interface RoadmapHorizonItem {
  id: string
  title: string
  description?: React.ReactNode
  /** Makes the title a link, to a spec or a discussion. */
  href?: string
}

export interface RoadmapHorizon {
  /** The big word, like `Now`. */
  label: string
  /** How sure it is, under the word, like `Committed`. */
  note?: React.ReactNode
  items: RoadmapHorizonItem[]
}

export interface Roadmap03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The lead under the heading. `null` hides it. */
  description?: React.ReactNode | null
  /** Usually three: what is being built, what comes next and what is being explored. */
  horizons?: RoadmapHorizon[]
  /** A line under the columns, like when it was last updated. `null` hides it. */
  footnote?: React.ReactNode | null
}

const defaultHorizons: RoadmapHorizon[] = [
  {
    label: 'Now',
    note: 'Committed, in the works',
    items: [
      {
        id: 'summaries',
        title: 'Thread summaries',
        description: 'A short recap on top of every long discussion.',
      },
      {
        id: 'widgets',
        title: 'Home screen widgets',
        description: 'Today’s tasks on iOS and Android.',
      },
      { id: 'sso', title: 'SAML single sign on', description: 'Okta, Entra ID, Google.' },
    ],
  },
  {
    label: 'Next',
    note: 'Planned, design has started',
    items: [
      { id: 'offline', title: 'Offline mode', description: 'Work on a plane, sync on landing.' },
      { id: 'webhooks', title: 'Webhooks', description: 'A signed request for every event.' },
      { id: 'views', title: 'Shared views', description: 'Filters and sorts the team can reuse.' },
    ],
  },
  {
    label: 'Later',
    note: 'Exploring, may change',
    items: [
      { id: 'plugins', title: 'Plugin marketplace' },
      { id: 'whiteboard', title: 'Whiteboards' },
      { id: 'voice', title: 'Voice notes with transcripts' },
    ],
  },
]

/**
 * Now, Next and Later in very big type, with what each holds set like an editorial index. The
 * further out a column, the lighter its word: solid, then muted, then only an outline, so how
 * sure each plan is reads at a glance. Columns rise in one after another as they come into view.
 */
function Roadmap03({
  eyebrow,
  title = 'What we are working on',
  description = 'No dates, just honest priorities. The further right, the less certain.',
  horizons = defaultHorizons,
  footnote = 'Updated every two weeks.',
  className,
  ...props
}: Roadmap03Props) {
  const headingId = React.useId()
  const gridRef = React.useRef<HTMLOListElement>(null)
  const ready = useMotionReady(gridRef)
  const inView = useInView(gridRef, { amount: 0.15 })

  return (
    <section
      data-slot="block-roadmap-03"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="grid gap-4 @3xl:grid-cols-[1fr_1fr] @3xl:items-end">
          <div>
            {eyebrow != null && (
              <p className="mb-3 text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>
            )}
            <h2 id={headingId} className="text-balance text-title">
              {title}
            </h2>
          </div>
          {description != null && (
            <p className="text-pretty text-lead text-muted-foreground @3xl:justify-self-end @3xl:text-right">
              {description}
            </p>
          )}
        </div>

        <ol ref={gridRef} className="mt-12 grid border-t @3xl:grid-cols-3">
          {horizons.map((horizon, index) => (
            <li
              key={horizon.label}
              data-slot="roadmap-horizon"
              style={{ animationDelay: `${index * 140}ms` }}
              className={cn(
                'flex flex-col border-b py-8 last:border-b-0 @3xl:border-b-0 @3xl:px-8 @3xl:first:pl-0 @3xl:last:pr-0 @3xl:border-l @3xl:first:border-l-0',
                ready === 'armed' &&
                  (inView
                    ? 'fill-mode-both duration-700 ease-out animate-in fade-in-0 slide-in-from-bottom-6'
                    : 'opacity-0'),
              )}
            >
              <span className="font-mono text-muted-foreground text-xs tabular-nums">
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3
                className={cn(
                  'mt-2 font-bold text-[clamp(3.5rem,8.5cqw,6.5rem)] leading-[0.9] tracking-tighter',
                  index === 1 && 'text-muted-foreground',
                  // The outline needs no fill colour, so the word stays legible on any background.
                  index >= 2 && 'text-transparent [-webkit-text-stroke:1.5px_var(--foreground)]',
                )}
              >
                {horizon.label}
              </h3>
              {horizon.note != null && (
                <p className="mt-4 flex items-center gap-2 text-muted-foreground text-sm">
                  {index === 0 && (
                    <span aria-hidden className="relative flex size-2">
                      <span className="absolute inset-0 animate-ping rounded-full bg-primary/60 motion-reduce:hidden" />
                      <span className="relative size-2 rounded-full bg-primary" />
                    </span>
                  )}
                  {horizon.note}
                </p>
              )}
              <ul className="mt-8 flex flex-col">
                {horizon.items.map((item) => (
                  <li
                    key={item.id}
                    className={cn(
                      'border-t py-4 first:border-t-0 first:pt-0',
                      index >= 2 && 'border-dashed',
                    )}
                  >
                    {item.href ? (
                      <a
                        href={item.href}
                        className="group inline-flex items-start gap-1 rounded-sm font-medium text-subheading outline-none hover:underline hover:underline-offset-4 focus-visible:ring-[3px] focus-visible:ring-ring/50"
                      >
                        {item.title}
                        <ArrowUpRightIcon
                          aria-hidden
                          className="mt-1 size-4 shrink-0 transition-transform duration-(--duration-fast,150ms) group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
                        />
                      </a>
                    ) : (
                      <p className="font-medium text-subheading">{item.title}</p>
                    )}
                    {item.description != null && (
                      <p className="mt-1 text-pretty text-muted-foreground text-sm">
                        {item.description}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>

        {footnote != null && <p className="mt-8 text-muted-foreground text-sm">{footnote}</p>}
      </div>
    </section>
  )
}

export { Roadmap03 }

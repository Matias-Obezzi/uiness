'use client'

import { ArrowUpRightIcon } from 'lucide-react'
import * as React from 'react'
import { HoverHighlight, HoverHighlightItem } from '@/components/ui/hover-highlight'
import { cn } from '@/lib/utils'

export interface CaseStudy {
  /** The company name, shown as the wordmark. */
  name: string
  /** Classes for the wordmark, to give each logo its own type: `font-serif italic`, `font-mono`. */
  className?: string
  /** The result, short and big: `−42%`, `3.1×`, `9 days`. */
  metric: string
  /** What the result measures: `churn in one quarter`. */
  label: string
  /** Where the full story lives. */
  href: string
}

export interface Logos04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  /** The words of each card's link. Screen readers hear the company name after them. */
  linkLabel?: string
  /** Four fill one row on wide containers. */
  studies?: CaseStudy[]
}

const defaultStudies: CaseStudy[] = [
  {
    name: 'Northwind',
    className: 'font-semibold tracking-tight',
    metric: '−42%',
    label: 'churn in one quarter',
    href: '#',
  },
  {
    name: 'lumen',
    className: 'font-serif italic',
    metric: '3.1×',
    label: 'faster release cycle',
    href: '#',
  },
  {
    name: 'HEXA',
    className: 'font-black tracking-[0.2em]',
    metric: '9 days',
    label: 'from signup to rollout',
    href: '#',
  },
  {
    name: 'orbital',
    className: 'font-mono font-medium',
    metric: '+$1.2M',
    label: 'pipeline in six months',
    href: '#',
  },
]

/**
 * A strip of customer wordmarks, each over the one number it moved and a link to the story.
 * One highlight slides from card to card as the pointer or focus moves, the whole card is
 * the link, and the arrow leans out on hover.
 */
function Logos04({
  title = 'Results, not logos',
  linkLabel = 'Read the story',
  studies = defaultStudies,
  className,
  ...props
}: Logos04Props) {
  const headingId = React.useId()
  return (
    <section
      data-slot="block-logos-04"
      aria-labelledby={headingId}
      className={cn('@container relative w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-12 @3xl:py-16">
        <h2 id={headingId} className="text-balance text-center text-caption text-muted-foreground">
          {title}
        </h2>
        <HoverHighlight
          highlightClassName="rounded-lg bg-muted/70"
          className="mt-8 rounded-xl border @3xl:mt-10"
        >
          <ul className="relative grid divide-y @xl:grid-cols-2 @xl:divide-y-0 @4xl:grid-cols-4 @4xl:divide-x">
            {studies.map((study) => (
              <li key={study.name} className="p-1.5">
                <HoverHighlightItem className="group/study flex h-full flex-col gap-6 rounded-lg p-5 has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50">
                  <span
                    className={cn(
                      'text-lg text-muted-foreground leading-none transition-colors duration-(--duration-normal,200ms) group-hover/study:text-foreground',
                      study.className,
                    )}
                  >
                    {study.name}
                  </span>
                  <span className="flex flex-col gap-1">
                    <span className="font-semibold text-4xl tabular-nums tracking-tight">
                      {study.metric}
                    </span>
                    <span className="text-muted-foreground text-sm">{study.label}</span>
                  </span>
                  <a
                    href={study.href}
                    className="mt-auto inline-flex items-center gap-1 font-medium text-sm outline-none after:absolute after:inset-0 after:rounded-lg"
                  >
                    {linkLabel}
                    <span className="sr-only">: {study.name}</span>
                    <ArrowUpRightIcon
                      aria-hidden
                      className="size-4 transition-transform duration-(--duration-normal,200ms) group-hover/study:translate-x-0.5 group-hover/study:-translate-y-0.5 motion-reduce:transition-none"
                    />
                  </a>
                </HoverHighlightItem>
              </li>
            ))}
          </ul>
        </HoverHighlight>
      </div>
    </section>
  )
}

export { Logos04 }

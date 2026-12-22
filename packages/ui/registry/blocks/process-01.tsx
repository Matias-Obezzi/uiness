'use client'

import { useActiveSection, useScrollEffect } from '@uiness/scroll'
import {
  CheckIcon,
  DatabaseIcon,
  GitMergeIcon,
  RocketIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
} from 'lucide-react'
import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface ProcessStep {
  title: string
  description?: React.ReactNode
  /** What the sticky panel shows while this step is being read, and what sits under it when narrow. */
  visual: React.ReactNode
}

export interface Process01Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode
  /** Three to five steps read best. */
  steps?: ProcessStep[]
  /** Line across the viewport that decides the active step, 0 top to 1 bottom. Default 0.5. */
  anchor?: number
}

const frame = 'flex h-full flex-col justify-center gap-3 rounded-2xl border bg-muted/40 p-6'

const defaultSteps: ProcessStep[] = [
  {
    title: 'Connect your sources',
    description:
      'Point it at Postgres, Stripe or a CSV. Read-only keys, nothing leaves your cloud.',
    visual: (
      <div className={frame}>
        {['Postgres', 'Stripe', 'orders.csv'].map((name, i) => (
          <div
            key={name}
            className="flex items-center gap-3 rounded-lg border bg-background px-4 py-3 shadow-xs"
          >
            <DatabaseIcon aria-hidden className="size-4 text-primary" />
            <span className="flex-1 font-medium text-sm">{name}</span>
            <span className={cn('size-2 rounded-full', i < 2 ? 'bg-emerald-500' : 'bg-border')} />
          </div>
        ))}
      </div>
    ),
  },
  {
    title: 'Map the fields once',
    description: 'Columns are matched by name and type. You confirm the few it is unsure about.',
    visual: (
      <div className={frame}>
        {[
          ['customer_id', 'Customer'],
          ['amount_cents', 'Revenue'],
          ['created', 'Date'],
        ].map(([from, to]) => (
          <div key={from} className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-sm">
            <code className="truncate rounded-md border bg-background px-2 py-1.5">{from}</code>
            <GitMergeIcon aria-hidden className="size-4 text-muted-foreground" />
            <span className="truncate rounded-md bg-primary/10 px-2 py-1.5 font-medium text-primary">
              {to}
            </span>
          </div>
        ))}
      </div>
    ),
  },
  {
    title: 'Set the rules',
    description: 'Decide who sees what and when alerts fire. Plain switches, no query language.',
    visual: (
      <div className={frame}>
        {[
          ['Finance sees revenue', true],
          ['Alert on refunds over $500', true],
          ['Share with contractors', false],
        ].map(([label, on]) => (
          <div
            key={String(label)}
            className="flex items-center justify-between gap-4 rounded-lg border bg-background px-4 py-3"
          >
            <span className="flex items-center gap-2 text-sm">
              <SlidersHorizontalIcon aria-hidden className="size-4 text-muted-foreground" />
              {label}
            </span>
            <span
              className={cn(
                'flex h-5 w-9 shrink-0 items-center rounded-full p-0.5',
                on ? 'justify-end bg-primary' : 'bg-input',
              )}
            >
              <span className="size-4 rounded-full bg-background shadow-xs" />
            </span>
          </div>
        ))}
      </div>
    ),
  },
  {
    title: 'Ship the dashboard',
    description: 'Publish to your team or embed it in your app. It stays live as the data moves.',
    visual: (
      <div className={cn(frame, 'items-center text-center')}>
        <span className="flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg">
          <RocketIcon aria-hidden className="size-6" />
        </span>
        <p className="font-semibold text-lg">Revenue overview is live</p>
        <p className="flex items-center gap-1.5 text-muted-foreground text-sm">
          <ShieldCheckIcon aria-hidden className="size-4 text-emerald-500" />
          Shared with 12 people
        </p>
      </div>
    ),
  },
]

/**
 * A "how it works" section: numbered steps on one side light up as you scroll, while a sticky
 * panel on the other crossfades to the visual of the step being read, and a line fills between
 * the numbers. In a narrow container each visual sits under its step instead. With reduced
 * motion there is no panel and nothing dims: every step shows its visual in place.
 */
function Process01({
  eyebrow = 'How it works',
  title = 'From raw data to a live dashboard in four steps',
  description = 'No pipelines to babysit and no SQL to write. Most teams are done before lunch.',
  steps = defaultSteps,
  anchor = 0.5,
  className,
  ...props
}: Process01Props) {
  const headingId = React.useId()
  const wrapRef = React.useRef<HTMLDivElement>(null)
  const listRef = React.useRef<HTMLOListElement>(null)
  const reduced = useReducedMotion()
  const active = useActiveSection(listRef, { anchor })

  // The line runs from the first number to the last and fills up to the anchor line. Written
  // straight to the DOM so scrolling does not re-render the block.
  useScrollEffect(listRef, ({ position, viewport }) => {
    const wrap = wrapRef.current
    const numbers = wrap?.querySelectorAll<HTMLElement>('[data-slot=process-01-number]')
    const first = numbers?.[0]
    const last = numbers?.[numbers.length - 1]
    if (!wrap || !first || !last) return
    const top = first.offsetTop + first.offsetHeight / 2
    const length = last.offsetTop + last.offsetHeight / 2 - top
    const fill = length > 0 ? (anchor * viewport - position - top) / length : 1
    wrap.style.setProperty('--process-top', `${top}px`)
    wrap.style.setProperty('--process-length', `${length}px`)
    wrap.style.setProperty('--process-fill', String(Math.min(1, Math.max(0, fill))))
  })

  return (
    <section
      data-slot="block-process-01"
      aria-labelledby={headingId}
      className={cn('@container relative w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="max-w-2xl">
          {eyebrow && <p className="mb-3 text-eyebrow text-primary uppercase">{eyebrow}</p>}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
        </div>

        <div className={cn('mt-12 grid gap-12', !reduced && '@3xl:grid-cols-2')}>
          <div ref={wrapRef} className="relative">
            <div
              aria-hidden
              className="absolute left-5 w-0.5 -translate-x-1/2 rounded-full bg-border"
              style={{ top: 'var(--process-top, 1.25rem)', height: 'var(--process-length, 0px)' }}
            >
              <div
                data-slot="process-01-progress"
                className="h-full origin-top rounded-full bg-primary transition-transform duration-150 ease-out motion-reduce:transition-none"
                style={{ transform: `scaleY(${reduced ? 1 : 'var(--process-fill, 0)'})` }}
              />
            </div>
            <ol ref={listRef} data-slot="process-01-steps">
              {steps.map((step, i) => {
                const state =
                  reduced || i === active ? 'active' : i < active ? 'complete' : 'upcoming'
                return (
                  <li
                    key={step.title}
                    data-slot="process-01-step"
                    data-state={state}
                    aria-current={!reduced && i === active ? 'step' : undefined}
                    className={cn(
                      'group/step flex gap-5 pb-10 last:pb-0',
                      !reduced && '@3xl:min-h-[50vh] @3xl:items-center @3xl:pb-0',
                    )}
                  >
                    <span
                      data-slot="process-01-number"
                      className="relative flex size-10 shrink-0 items-center justify-center rounded-full border-2 bg-background font-semibold text-muted-foreground text-sm tabular-nums transition-colors duration-300 group-data-[state=active]/step:border-primary group-data-[state=complete]/step:border-primary group-data-[state=active]/step:bg-primary group-data-[state=complete]/step:text-primary group-data-[state=active]/step:text-primary-foreground"
                    >
                      {state === 'complete' ? <CheckIcon aria-hidden className="size-4" /> : i + 1}
                      {state === 'complete' && <span className="sr-only">{i + 1}</span>}
                    </span>
                    <div className="min-w-0 flex-1 pt-1.5">
                      <h3 className="font-semibold text-xl tracking-tight transition-colors duration-300 group-data-[state=upcoming]/step:text-muted-foreground">
                        {step.title}
                      </h3>
                      {step.description && (
                        <div className="mt-2 max-w-prose text-pretty text-muted-foreground transition-opacity duration-300 group-data-[state=upcoming]/step:opacity-60">
                          {step.description}
                        </div>
                      )}
                      <div className={cn('mt-6 h-64', !reduced && '@3xl:hidden')}>
                        {step.visual}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>

          {!reduced && (
            <div
              data-slot="process-01-panel"
              className="sticky top-[calc(50vh-12rem)] hidden h-96 @3xl:block"
            >
              {steps.map((step, i) => (
                <div
                  key={step.title}
                  aria-hidden={i !== active}
                  data-slot="process-01-visual"
                  data-state={i === active ? 'active' : 'inactive'}
                  className="absolute inset-0 transition-[opacity,scale,filter] duration-500 ease-out data-[state=inactive]:pointer-events-none data-[state=inactive]:scale-95 data-[state=inactive]:opacity-0 data-[state=inactive]:blur-sm"
                >
                  {step.visual}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export { Process01 }

'use client'

import * as React from 'react'
import { Compare } from '@/components/ui/compare'
import { cn } from '@/lib/utils'

export interface WorkflowStep {
  title: string
  /** A short fact under the step, like the tool or the time it takes. */
  meta?: string
}

/** One side of the slider: a way of working, step by step. */
export interface Workflow {
  /** The corner caption, like `Before`. */
  label: string
  title: string
  steps: WorkflowStep[]
  /** What it costs in all, like `4 h 30 min a week`. */
  total?: string
}

export interface ComparisonStat {
  value: string
  label: string
}

export interface Comparison02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The lead under the heading. `null` hides it. */
  description?: React.ReactNode | null
  /** The old way, on the left. */
  before?: Workflow
  /** Your way, on the right. */
  after?: Workflow
  /** Where the divider starts, 0 to 100. Default 50. */
  initial?: number
  /** Accessible name of the divider. */
  sliderLabel?: string
  /** Facts under the slider that sum up the difference. An empty list hides the row. */
  stats?: ComparisonStat[]
}

const defaultBefore: Workflow = {
  label: 'Before',
  title: 'The weekly report, by hand',
  steps: [
    { title: 'Export from the CRM', meta: 'CSV' },
    { title: 'Clean it in a spreadsheet', meta: '40 min' },
    { title: 'Copy charts into slides', meta: '25 min' },
    { title: 'Chase missing numbers', meta: 'Slack' },
    { title: 'Email the deck', meta: 'v3_final' },
    { title: 'Answer “which version?”', meta: 'again' },
  ],
  total: '4 h 30 min a week',
}

const defaultAfter: Workflow = {
  label: 'After',
  title: 'The weekly report, on its own',
  steps: [
    { title: 'Connect the CRM once', meta: '2 min' },
    { title: 'Pick the charts', meta: 'live' },
    { title: 'Share one link', meta: 'always current' },
  ],
  total: '10 min, once',
}

const defaultStats: ComparisonStat[] = [
  { value: '−96%', label: 'time spent each week' },
  { value: '1', label: 'tool instead of five' },
  { value: '0', label: 'decks out of date' },
]

function WorkflowPanel({
  workflow,
  tone,
  className,
}: {
  workflow: Workflow
  tone: 'before' | 'after'
  className?: string
}) {
  return (
    <div
      className={cn(
        // Opaque, since the old way is drawn over the new one.
        'flex flex-col gap-6 px-5 pt-12 pb-6 @2xl:px-8 @2xl:pt-14 @2xl:pb-8',
        tone === 'before'
          ? 'bg-muted text-foreground'
          : 'bg-[color-mix(in_oklab,var(--color-primary)_8%,var(--color-card))] text-card-foreground',
        className,
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-subheading">{workflow.title}</h3>
        {workflow.total && (
          <p
            className={cn(
              'font-medium text-sm tabular-nums',
              tone === 'before' ? 'text-muted-foreground' : 'text-primary',
            )}
          >
            {workflow.total}
          </p>
        )}
      </div>
      <ol className="grid gap-3 @md:grid-cols-2 @2xl:grid-cols-3">
        {workflow.steps.map((step, i) => (
          <li
            key={step.title}
            className={cn(
              'flex items-start gap-3 rounded-xl border p-3 text-sm leading-tight',
              tone === 'before'
                ? 'border-dashed bg-background/60'
                : 'border-primary/30 bg-background shadow-sm',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'flex size-6 shrink-0 items-center justify-center rounded-full font-medium text-xs tabular-nums',
                tone === 'before'
                  ? 'bg-foreground/10 text-muted-foreground'
                  : 'bg-primary text-primary-foreground',
              )}
            >
              {i + 1}
            </span>
            <span className="min-w-0">
              <span className="block font-medium">{step.title}</span>
              {step.meta && (
                <span className="mt-0.5 block text-caption text-muted-foreground">{step.meta}</span>
              )}
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}

/**
 * Two ways of doing the same job, one drawn over the other, with a divider you drag (or move
 * with the arrow keys) to wipe from the old way to yours. Each side is a grid of numbered steps and what
 * it costs in all. Both sides stay in the page for screen readers; the divider only changes
 * what is seen. A row of short facts under it sums up the gap.
 */
function Comparison02({
  eyebrow = 'Before and after',
  title = 'Same job, a fraction of the steps',
  description = 'Drag the divider to see how the weekly report changes when it builds itself.',
  before = defaultBefore,
  after = defaultAfter,
  initial = 50,
  sliderLabel = 'Drag to compare the two ways of working',
  stats = defaultStats,
  className,
  ...props
}: Comparison02Props) {
  const headingId = React.useId()

  return (
    <section
      data-slot="block-comparison-02"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-6 py-16 @3xl:py-24">
        <div className="mx-auto max-w-2xl text-center">
          {eyebrow != null && (
            <p className="mb-3 text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>
          )}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description != null && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
        </div>

        <Compare
          className="mt-12 rounded-3xl border shadow-xl shadow-primary/5"
          initial={initial}
          labels={[before.label, after.label]}
          aria-label={sliderLabel}
          getValueText={(v) =>
            `${Math.round(v)}% ${before.label}, ${100 - Math.round(v)}% ${after.label}`
          }
          before={
            <div className="h-full">
              <WorkflowPanel workflow={before} tone="before" className="h-full" />
            </div>
          }
          after={
            // The old way sits in the same cell, unseen, so the box is as tall as the taller side.
            // The extra wrapper keeps the grid: Compare sets its direct child to display: block.
            <div>
              <div className="grid">
                <WorkflowPanel workflow={after} tone="after" className="col-start-1 row-start-1" />
                <div aria-hidden className="invisible col-start-1 row-start-1">
                  <WorkflowPanel workflow={before} tone="before" />
                </div>
              </div>
            </div>
          }
        />

        {stats.length > 0 && (
          <dl className="mt-10 grid gap-6 text-center @xl:grid-cols-3">
            {stats.map((stat) => (
              // dt has to come first in the markup; the column flips it under the number.
              <div key={stat.label} className="flex flex-col-reverse gap-1">
                <dt className="text-muted-foreground text-sm">{stat.label}</dt>
                <dd className="font-semibold text-4xl tabular-nums tracking-tight">{stat.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  )
}

export { Comparison02 }

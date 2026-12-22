'use client'

import { CheckIcon, ClockIcon, SparklesIcon } from 'lucide-react'
import * as React from 'react'
import { Odometer } from '@/components/ui/odometer'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface WorkflowStep {
  title: string
  /** Minutes the step takes the old way. Leave it out for a step only the new way has. */
  before?: number
  /** Minutes it takes with the product. Leave it out for a step the product removes. */
  after?: number
}

export interface Features05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode
  /** Every step of the job, in order, with what it costs each way. */
  steps?: WorkflowStep[]
  /** Names of the two ways, on the switch. */
  ways?: [string, string]
  /** The words beside the total, like "per weekly report". */
  per?: React.ReactNode
  /** The line under the total once the new way shows. `null` hides it. */
  saved?: ((percent: number) => React.ReactNode) | null
  /** Which way shows first. Default `before`. */
  defaultWay?: 'before' | 'after'
}

const defaultSteps: WorkflowStep[] = [
  { title: 'Export numbers from three dashboards', before: 45 },
  { title: 'Paste them into the report template', before: 30 },
  { title: 'Chase teammates for their updates', before: 60 },
  { title: 'Numbers and updates arrive on their own', after: 2 },
  { title: 'Write the summary', before: 50, after: 8 },
  { title: 'Format, proofread and fix the charts', before: 40 },
  { title: 'Share it with the team', before: 35, after: 1 },
]

const minutes = { style: 'unit', unit: 'minute', unitDisplay: 'short' } as const

/**
 * The same job done two ways. A switch flips between them: steps the product removes are struck
 * out and fold away, new ones slide in, and the total time rolls down like an odometer. Every
 * step stays readable by screen readers in the way that is shown.
 */
function Features05({
  eyebrow = 'Before and after',
  title = 'The weekly report, minus the busywork',
  description = 'Same report, same people. Flip the switch to see which steps are left.',
  steps = defaultSteps,
  ways = ['The old way', 'With us'],
  per = 'per weekly report',
  saved = (percent) => `${percent}% less time`,
  defaultWay = 'before',
  className,
  ...props
}: Features05Props) {
  const headingId = React.useId()
  const [way, setWay] = React.useState<'before' | 'after'>(defaultWay)
  const after = way === 'after'
  const total = (side: 'before' | 'after') => steps.reduce((sum, s) => sum + (s[side] ?? 0), 0)
  const was = total('before')
  const now = total('after')
  const percent = was > 0 ? Math.round((1 - now / was) * 100) : 0
  const locale = useLocale()
  const format = (n: number) => new Intl.NumberFormat(locale, minutes).format(n)

  return (
    <section
      data-slot="block-features-05"
      aria-labelledby={headingId}
      className={cn('@container relative w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-16 @3xl:grid-cols-2 @3xl:items-center @3xl:gap-16 @3xl:py-24">
        <div className="flex flex-col items-start">
          {eyebrow && <p className="mb-3 text-eyebrow text-primary uppercase">{eyebrow}</p>}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
          <SegmentedControl
            aria-labelledby={headingId}
            value={way}
            onValueChange={(value) => setWay(value as 'before' | 'after')}
            size="lg"
            className="mt-8"
          >
            <SegmentedControlItem value="before">{ways[0]}</SegmentedControlItem>
            <SegmentedControlItem value="after">
              <SparklesIcon aria-hidden />
              {ways[1]}
            </SegmentedControlItem>
          </SegmentedControl>
          <div className="mt-8 flex flex-wrap items-end gap-x-4 gap-y-2">
            <Odometer
              value={after ? now : was}
              format={minutes}
              data-slot="features-05-total"
              className={cn(
                'font-semibold text-[clamp(3rem,10cqw,4.5rem)] leading-none tracking-tight transition-colors duration-(--duration-slow,300ms)',
                after && 'text-primary',
              )}
            />
            <span className="pb-1 text-muted-foreground">{per}</span>
          </div>
          {/* The line keeps its height while empty, so nothing jumps when it fills. */}
          {saved && (
            <p
              aria-live="polite"
              className="mt-3 min-h-5 font-medium text-emerald-700 text-sm dark:text-emerald-400"
            >
              {after && percent > 0 && saved(percent)}
            </p>
          )}
        </div>

        <div
          data-way={way}
          className={cn(
            'relative overflow-hidden rounded-2xl border p-2 shadow-sm transition-[background-color,border-color,box-shadow] duration-(--duration-slower,500ms)',
            after
              ? 'border-primary/30 bg-primary/5 shadow-[0_20px_60px_-20px_color-mix(in_oklab,var(--primary)_45%,transparent)]'
              : 'bg-[repeating-linear-gradient(135deg,color-mix(in_oklab,var(--foreground)_5%,transparent)_0_8px,transparent_8px_16px)]',
          )}
        >
          <ol className="flex flex-col">
            {steps.map((step) => {
              const here = after ? step.after : step.before
              const shown = here !== undefined
              const removed = after && step.before !== undefined && step.after === undefined
              const fresh = after && step.before === undefined
              return (
                <li
                  key={step.title}
                  aria-hidden={!shown || undefined}
                  className={cn(
                    'grid transition-[grid-template-rows,opacity] duration-(--duration-slower,500ms) ease-emphasized motion-reduce:transition-none',
                    shown ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                    // A removed step lingers struck out for a beat before it folds.
                    removed && 'delay-300',
                  )}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div
                      className={cn(
                        'm-1 flex items-center gap-3 rounded-xl border bg-background px-4 py-3 shadow-xs transition-[translate,border-color] duration-(--duration-slower,500ms) ease-emphasized motion-reduce:transition-none',
                        fresh && 'border-primary/40',
                        !shown && !removed && '-translate-x-4',
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          'flex size-7 shrink-0 items-center justify-center rounded-full transition-colors',
                          after
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground',
                        )}
                      >
                        {after ? (
                          <CheckIcon className="size-3.5" />
                        ) : (
                          <ClockIcon className="size-3.5" />
                        )}
                      </span>
                      <span
                        className={cn(
                          'min-w-0 flex-1 text-pretty text-sm decoration-2 decoration-destructive/70',
                          removed && 'text-muted-foreground line-through',
                        )}
                      >
                        {step.title}
                      </span>
                      <span
                        className={cn(
                          'shrink-0 text-caption tabular-nums',
                          after ? 'text-muted-foreground' : 'text-destructive',
                        )}
                      >
                        {format(here ?? step.before ?? 0)}
                      </span>
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </section>
  )
}

export { Features05 }

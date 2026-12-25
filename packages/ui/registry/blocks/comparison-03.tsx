'use client'

import { ArrowRightIcon, CheckIcon, XIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { NumberTicker } from '@/components/ui/number-ticker'
import { useInView } from '@/hooks/use-in-view'
import { useMotionReady } from '@/hooks/use-motion-ready'
import { cn } from '@/lib/utils'

/** `true` a tick, `false` a cross, or a short text that counts as a tick. */
export type VersusValue = boolean | string

export interface VersusRow {
  label: string
  us: VersusValue
  them: VersusValue
}

export interface Comparison03Labels {
  yes: string
  no: string
  /** Before the saving. */
  save: string
  /** After each price and the saving, like `a year`. */
  period: string
}

export interface Comparison03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** Your product, on the right. */
  brand?: { name: string }
  /** What people use instead, on the left. */
  them?: { name: string }
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode | null
  /** Default `<them.name> or <brand.name>?`. */
  title?: React.ReactNode
  /** The lead under the heading. `null` hides it. */
  description?: React.ReactNode | null
  rows?: VersusRow[]
  /** What each side costs over `labels.period`. The saving is the difference. `null` hides prices and the saving. */
  cost?: { us: number; them: number } | null
  /** ISO 4217 code for the prices. Default `USD`. */
  currency?: string
  /** Locale for the prices. Default `en-US`. */
  locale?: string
  /** A button under your side. `null` hides it. */
  action?: { label: string; href: string } | null
  labels?: Partial<Comparison03Labels>
}

const defaultRows: VersusRow[] = [
  { label: 'Set up in an afternoon', us: true, them: false },
  { label: 'One bill for the whole team', us: true, them: false },
  { label: 'Works offline', us: true, them: 'Desktop only' },
  { label: 'Automations', us: 'Unlimited', them: '3 apps to glue' },
  { label: 'Granular permissions', us: true, them: true },
  { label: 'A human answers support', us: '2 h median', them: false },
]

const defaultLabels: Comparison03Labels = {
  yes: 'Yes',
  no: 'No',
  save: 'Switch and save',
  period: 'a year',
}

function Mark({
  value,
  tone,
  labels,
}: {
  value: VersusValue
  tone: 'us' | 'them'
  labels: Comparison03Labels
}) {
  if (value === false)
    return (
      <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <XIcon aria-hidden className="size-3.5" strokeWidth={3} />
        <span className="sr-only">{labels.no}</span>
      </span>
    )
  return (
    <span
      className={cn(
        'inline-flex size-6 shrink-0 items-center justify-center rounded-full',
        tone === 'us' ? 'bg-primary text-primary-foreground' : 'bg-foreground/10 text-foreground',
      )}
    >
      <CheckIcon aria-hidden className="size-3.5" strokeWidth={3} />
      {value === true && <span className="sr-only">{labels.yes}</span>}
    </span>
  )
}

/**
 * Us versus them as two cards side by side: the usual way on the left, muted and tilted a little
 * off true, and yours on the right, lifted and level. The rows tick in one after another as the
 * cards scroll into view, and under them the yearly saving counts up. Every tick and cross is
 * read out in words; with reduced motion everything is simply there. Narrow, the cards stack.
 */
function Comparison03({
  brand = { name: 'Acme' },
  them = { name: 'The usual stack' },
  eyebrow,
  title = `${them.name} or ${brand.name}?`,
  description = 'Everything you get, against what you are paying for now.',
  rows = defaultRows,
  cost = { us: 1188, them: 4320 },
  currency = 'USD',
  locale = 'en-US',
  action = { label: `Switch to ${brand.name}`, href: '#' },
  labels: labelsProp,
  className,
  ...props
}: Comparison03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const list = React.useRef<HTMLDivElement>(null)
  const inView = useInView(list, { amount: 0.3 })
  const ready = useMotionReady(list)
  // Hidden only once we know the rows will animate in: never on the server, nor with reduced motion.
  const waiting = ready === 'armed' && !inView
  const playing = ready === 'armed' && inView
  const format = React.useMemo<Intl.NumberFormatOptions>(
    () => ({
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
      maximumFractionDigits: 0,
    }),
    [currency],
  )
  const money = new Intl.NumberFormat(locale, format)
  const saving = cost ? cost.them - cost.us : 0

  const side = (tone: 'us' | 'them') => {
    const name = tone === 'us' ? brand.name : them.name
    return (
      <div
        data-side={tone}
        className={cn(
          'flex flex-col rounded-3xl border p-6 @2xl:p-8',
          tone === 'us'
            ? 'z-10 bg-card text-card-foreground shadow-2xl shadow-primary/10 ring-1 ring-primary/30'
            : 'bg-muted/60 text-muted-foreground @2xl:-rotate-2 @2xl:translate-y-3',
        )}
      >
        <div className="flex items-baseline justify-between gap-4">
          <h3 className={cn('text-subheading', tone === 'us' && 'text-foreground')}>{name}</h3>
          {cost && (
            <p className="text-sm tabular-nums">
              <span className={cn('font-semibold', tone === 'us' && 'text-foreground')}>
                {money.format(cost[tone])}
              </span>{' '}
              {labels.period}
            </p>
          )}
        </div>
        <ul className="mt-6 flex-1 divide-y">
          {rows.map((row, i) => {
            const value = row[tone]
            return (
              <li
                key={row.label}
                className={cn(
                  'flex items-center gap-3 py-3 text-sm',
                  waiting && 'opacity-0',
                  playing &&
                    'fill-mode-backwards animate-in fade-in slide-in-from-bottom-2 duration-500',
                )}
                // Your side lands a beat after theirs, row by row.
                style={
                  playing
                    ? { animationDelay: `${i * 90 + (tone === 'us' ? 200 : 0)}ms` }
                    : undefined
                }
              >
                <Mark value={value} tone={tone} labels={labels} />
                <span
                  className={cn(
                    tone === 'us' && 'text-foreground',
                    value === false && 'line-through decoration-muted-foreground/40',
                  )}
                >
                  {row.label}
                </span>
                {typeof value === 'string' && (
                  <span className="ml-auto text-right text-caption">{value}</span>
                )}
              </li>
            )
          })}
        </ul>
        {tone === 'us' && action && (
          <Button asChild size="lg" className="mt-6 w-full">
            <a href={action.href}>
              {action.label}
              <ArrowRightIcon aria-hidden />
            </a>
          </Button>
        )}
      </div>
    )
  }

  return (
    <section
      data-slot="block-comparison-03"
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

        <div ref={list} className="mt-12 grid gap-4 @2xl:grid-cols-2 @2xl:gap-0">
          {side('them')}
          {side('us')}
        </div>

        {cost && saving > 0 && (
          <p className="mt-10 flex flex-col items-center gap-x-3 gap-y-1 text-center @md:flex-row @md:items-baseline @md:justify-center">
            <span className="text-muted-foreground">{labels.save}</span>
            <NumberTicker
              value={saving}
              locale={locale}
              format={format}
              className="font-semibold text-5xl text-primary tracking-tight"
            />
            <span className="text-muted-foreground">{labels.period}</span>
          </p>
        )}
      </div>
    </section>
  )
}

export { Comparison03 }

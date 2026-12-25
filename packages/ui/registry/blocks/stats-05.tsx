'use client'

import { ArrowRightIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Gauge } from '@/components/ui/gauge'
import { Odometer } from '@/components/ui/odometer'
import { Slider } from '@/components/ui/slider'
import { useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface Stats05Action {
  label: string
  href: string
}

export interface Stats05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode
  /** What one seat costs a month, in `currency`. Default 12. */
  pricePerSeat?: number
  /** ISO currency code for the money figures. Default `USD`. */
  currency?: string
  /** Where the sliders start. */
  defaultTeam?: number
  defaultHours?: number
  defaultRate?: number
  teamLabel?: string
  hoursLabel?: string
  rateLabel?: string
  savingsLabel?: string
  hoursBackLabel?: string
  returnLabel?: string
  paybackLabel?: string
  /** Caption of the ring: the share of a 40 hour week each person gets back. */
  weekLabel?: string
  /** The small print under the results: what the math assumes. Defaults to the weeks and the price. `null` hides it. */
  footnote?: React.ReactNode
  action?: Stats05Action | null
}

/** Working weeks in a year, after holidays. */
const WEEKS = 48

/**
 * A savings calculator that answers with stats: three sliders (team size, hours saved a week,
 * hourly cost) on one side, and on the other the net savings a year rolling like an odometer,
 * a ring for the share of each week given back, and the return and payback that follow. Every
 * figure updates as a slider moves.
 */
function Stats05({
  eyebrow,
  title = 'See what your team gets back',
  description = 'Move the sliders to match your team. The numbers are yours to keep.',
  pricePerSeat = 12,
  currency = 'USD',
  defaultTeam = 25,
  defaultHours = 3,
  defaultRate = 60,
  teamLabel = 'Team size',
  hoursLabel = 'Hours saved per person, each week',
  rateLabel = 'Average hourly cost',
  savingsLabel = 'Net savings a year',
  hoursBackLabel = 'Hours back a year',
  returnLabel = 'Return on spend',
  paybackLabel = 'Days to pay back',
  weekLabel = 'of each week back',
  footnote,
  action = { label: 'Start saving', href: '#' },
  className,
  ...props
}: Stats05Props) {
  const headingId = React.useId()
  const locale = useLocale()
  const [team, setTeam] = React.useState(defaultTeam)
  const [hours, setHours] = React.useState(defaultHours)
  const [rate, setRate] = React.useState(defaultRate)

  const money: Intl.NumberFormatOptions = { style: 'currency', currency, maximumFractionDigits: 0 }
  const hoursBack = team * hours * WEEKS
  const savings = hoursBack * rate
  const cost = team * pricePerSeat * 12
  const net = savings - cost
  const multiple = cost ? savings / cost : 0
  const payback = savings ? Math.ceil(cost / (savings / 365)) : 0

  const fmtMoney = (n: number) => new Intl.NumberFormat(locale, money).format(n)
  const note =
    footnote === undefined
      ? `Assumes ${WEEKS} working weeks a year and ${fmtMoney(pricePerSeat)} per seat a month.`
      : footnote

  const sliders = [
    { label: teamLabel, value: team, set: setTeam, min: 1, max: 500, step: 1, show: String(team) },
    {
      label: hoursLabel,
      value: hours,
      set: setHours,
      min: 0.5,
      max: 20,
      step: 0.5,
      show: `${hours} h`,
    },
    {
      label: rateLabel,
      value: rate,
      set: setRate,
      min: 15,
      max: 250,
      step: 5,
      show: fmtMoney(rate),
    },
  ]

  return (
    <section
      data-slot="block-stats-05"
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

        <div className="mt-10 grid gap-4 @4xl:grid-cols-[2fr_3fr]">
          <div className="flex flex-col gap-8 rounded-2xl border bg-card p-6 @3xl:p-8">
            {sliders.map((s) => (
              <SliderRow key={s.label} {...s} />
            ))}
            {action && (
              <Button asChild size="lg" className="group mt-auto self-start rounded-full">
                <a href={action.href}>
                  {action.label}
                  <ArrowRightIcon className="transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
                </a>
              </Button>
            )}
          </div>

          <div className="flex flex-col gap-6 rounded-2xl bg-primary/5 p-6 ring-1 ring-primary/15 @3xl:p-8">
            <div>
              <p className="text-muted-foreground text-sm">{savingsLabel}</p>
              {/* An output is a polite live region: the new total is read once a slider settles. */}
              <output className="mt-1 block font-semibold text-5xl text-primary tracking-tight @5xl:text-6xl">
                <Odometer value={net} format={money} />
              </output>
            </div>
            <div className="grid items-center gap-6 @md:grid-cols-[auto_1fr]">
              <Gauge
                variant="ring"
                value={(hours / 40) * 100}
                label={weekLabel}
                size={150}
                formatValue={(v) => `${Math.round(v)}%`}
                className="mx-auto"
              />
              <dl className="grid grid-cols-3 divide-x border-y @md:grid-cols-1 @md:divide-x-0 @md:divide-y">
                {[
                  { label: hoursBackLabel, value: <Odometer value={hoursBack} /> },
                  {
                    label: returnLabel,
                    value: (
                      <>
                        <Odometer value={multiple} decimals={1} />×
                      </>
                    ),
                  },
                  { label: paybackLabel, value: <Odometer value={payback} /> },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex min-w-0 flex-col gap-1 px-3 py-4 first:pl-0 @md:flex-row-reverse @md:items-baseline @md:justify-between @md:px-0"
                  >
                    <dt className="text-muted-foreground text-xs @md:text-sm">{row.label}</dt>
                    <dd className="font-semibold text-xl tabular-nums tracking-tight @md:text-2xl">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
            {note && <p className="mt-auto text-muted-foreground text-xs">{note}</p>}
          </div>
        </div>
      </div>
    </section>
  )
}

function SliderRow({
  label,
  value,
  set,
  min,
  max,
  step,
  show,
}: {
  label: string
  value: number
  set: (value: number) => void
  min: number
  max: number
  step: number
  show: string
}) {
  const id = React.useId()
  return (
    <div className="grid gap-3">
      <div className="flex items-baseline justify-between gap-4">
        <span id={id} className="font-medium text-sm">
          {label}
        </span>
        <span aria-hidden className="font-semibold tabular-nums">
          {show}
        </span>
      </div>
      <Slider
        aria-labelledby={id}
        value={[value]}
        onValueChange={([next]) => next !== undefined && set(next)}
        min={min}
        max={max}
        step={step}
      />
    </div>
  )
}

export { Stats05 }

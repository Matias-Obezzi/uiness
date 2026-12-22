'use client'

import { ArrowRightIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Odometer } from '@/components/ui/odometer'
import { Slider } from '@/components/ui/slider'
import { cn } from '@/lib/utils'

/** What the reader does today. */
export interface MigrationInputs {
  seats: number
  /** Hours each person loses a week to the work you take over. */
  hours: number
  /** What they pay now, per seat a month. */
  price: number
}

/** What switching changes. */
export interface MigrationOffer {
  /** Your price per seat a month. */
  price: number
  /** Share of the lost hours you win back, 0 to 1. */
  timeSaved: number
  /** What an hour of someone's time is worth. */
  hourlyRate: number
}

/** Yearly costs today and after the switch, tools plus time, and what the switch saves. */
export function migrationSavings({ seats, hours, price }: MigrationInputs, offer: MigrationOffer) {
  const hoursSaved = seats * hours * 52 * offer.timeSaved
  const before = seats * price * 12 + seats * hours * 52 * offer.hourlyRate
  const after = seats * offer.price * 12 + (seats * hours * 52 - hoursSaved) * offer.hourlyRate
  return { hoursSaved, before, after, saving: before - after }
}

interface Field {
  key: keyof MigrationInputs
  min: number
  max: number
  step: number
}

const fields: Field[] = [
  { key: 'seats', min: 1, max: 500, step: 1 },
  { key: 'hours', min: 0, max: 20, step: 0.5 },
  { key: 'price', min: 0, max: 100, step: 1 },
]

export interface Comparison05Labels {
  seats: string
  hours: string
  price: string
  /** The headline number. */
  saving: string
  hoursBack: string
  today: string
  /** `{name}` becomes the brand. */
  after: string
  /** After the yearly figures. */
  perYear: string
}

export interface Comparison05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  brand?: { name: string }
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The lead under the heading. `null` hides it. */
  description?: React.ReactNode | null
  /** Where the sliders start. */
  defaultInputs?: MigrationInputs
  offer?: MigrationOffer
  /** ISO 4217 code for the money. Default `USD`. */
  currency?: string
  /** Locale for the numbers. Default `en-US`. */
  locale?: string
  /** A button under the result. `null` hides it. */
  action?: { label: string; href: string } | null
  /** A line under the result. Default: the assumptions behind the figures. `null` hides it. */
  note?: React.ReactNode | null
  labels?: Partial<Comparison05Labels>
}

const defaultLabels: Comparison05Labels = {
  seats: 'People on the team',
  hours: 'Hours each loses a week',
  price: 'What you pay per seat a month',
  saving: 'You save',
  hoursBack: 'hours back',
  today: 'Today',
  after: 'With {name}',
  perYear: 'a year',
}

/**
 * A switching calculator: three sliders for the team, the hours lost to busywork and today's price
 * per seat, and beside them what moving over saves in a year. The total and the hours won back
 * roll to each new value, and two bars set today's yearly cost, tools plus time, against the cost
 * after the switch. The maths is `migrationSavings`, exported so you can show the same figures
 * elsewhere. Stacks when narrow.
 */
function Comparison05({
  brand = { name: 'Acme' },
  eyebrow = 'Switching calculator',
  title = 'What moving over is worth',
  description = 'Tell us about your team. We count the seats and the hours.',
  defaultInputs = { seats: 25, hours: 3, price: 18 },
  offer = { price: 10, timeSaved: 0.6, hourlyRate: 45 },
  currency = 'USD',
  locale = 'en-US',
  action = { label: 'Start the move', href: '#' },
  note,
  labels: labelsProp,
  className,
  ...props
}: Comparison05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [inputs, setInputs] = React.useState(defaultInputs)
  const result = migrationSavings(inputs, offer)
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
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 })
  const show = { seats: number.format, hours: number.format, price: money.format }
  const noteText =
    note === undefined
      ? `Assumes an hour is worth ${money.format(offer.hourlyRate)} and ${Math.round(offer.timeSaved * 100)}% of the lost hours come back.`
      : note
  const widest = Math.max(result.before, result.after, 1)

  const bars = [
    { label: labels.today, value: result.before, tone: 'bg-muted-foreground/30' },
    { label: labels.after.replace('{name}', brand.name), value: result.after, tone: 'bg-primary' },
  ]

  return (
    <section
      data-slot="block-comparison-05"
      aria-labelledby={`${id}-heading`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="max-w-2xl">
          {eyebrow != null && (
            <p className="mb-3 text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>
          )}
          <h2 id={`${id}-heading`} className="text-balance text-title">
            {title}
          </h2>
          {description != null && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
        </div>

        <div className="mt-12 grid gap-8 @4xl:grid-cols-[1fr_26rem] @4xl:items-stretch">
          <div className="flex flex-col justify-center gap-8 rounded-3xl border p-6 @2xl:p-8">
            {fields.map((field) => {
              const labelId = `${id}-${field.key}`
              const value = inputs[field.key]
              return (
                <div key={field.key} className="grid gap-4">
                  <div className="flex items-baseline justify-between gap-4">
                    <span id={labelId} className="font-medium text-sm">
                      {labels[field.key]}
                    </span>
                    <output
                      aria-labelledby={labelId}
                      className="font-semibold text-xl tabular-nums tracking-tight"
                    >
                      {show[field.key](value)}
                    </output>
                  </div>
                  <Slider
                    aria-labelledby={labelId}
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    value={[value]}
                    onValueChange={([next]) =>
                      setInputs((prev) => ({ ...prev, [field.key]: next ?? field.min }))
                    }
                  />
                </div>
              )
            })}
          </div>

          <div className="flex flex-col rounded-3xl bg-primary/5 p-6 ring-1 ring-primary/20 @2xl:p-8">
            <p className="font-medium text-sm">{labels.saving}</p>
            <p aria-live="polite" className="mt-1 flex flex-wrap items-baseline gap-x-2">
              <Odometer
                value={Math.max(0, result.saving)}
                locale={locale}
                format={format}
                duration={600}
                className="font-semibold text-5xl text-primary tracking-tight"
              />
              <span className="text-muted-foreground text-sm">{labels.perYear}</span>
            </p>
            <p className="mt-3 text-sm">
              <Odometer
                value={Math.round(result.hoursSaved)}
                locale={locale}
                duration={600}
                className="font-semibold"
              />{' '}
              <span className="text-muted-foreground">
                {labels.hoursBack} {labels.perYear}
              </span>
            </p>

            <dl className="mt-8 grid gap-4">
              {bars.map((bar) => (
                <div
                  key={bar.label}
                  className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-1.5 text-sm"
                >
                  <dt className="text-muted-foreground">{bar.label}</dt>
                  <dd className="font-medium tabular-nums">{money.format(bar.value)}</dd>
                  <dd
                    aria-hidden
                    className="col-span-2 h-3 overflow-hidden rounded-full bg-background"
                  >
                    <div
                      className={cn(
                        'h-full origin-left rounded-full transition-transform duration-500 ease-out motion-reduce:transition-none',
                        bar.tone,
                      )}
                      style={{ transform: `scaleX(${bar.value / widest})` }}
                    />
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-auto pt-8">
              {action && (
                <Button asChild size="lg" className="w-full">
                  <a href={action.href}>
                    {action.label}
                    <ArrowRightIcon aria-hidden />
                  </a>
                </Button>
              )}
              {noteText != null && (
                <p className="mt-4 text-center text-caption text-muted-foreground">{noteText}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export { Comparison05 }

'use client'

import { CheckIcon, MinusIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { NumberTicker } from '@/components/ui/number-ticker'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

export interface Product04Stat {
  label: string
  value: number
  unit?: string
  decimals?: number
}

export interface Product04Model {
  id: string
  name: string
  /** A short line on who it is for. */
  tagline?: string
  price: number
  image: { src: string; alt: string }
  /** The headline numbers. Give every model the same ones in the same order, so they count between models. */
  stats: Product04Stat[]
}

export interface Product04Spec {
  label: string
  /** A value per model id. `true` and `false` show as a check and a dash. */
  values: Record<string, string | boolean>
}

export interface Product04Labels {
  model: string
  compare: string
  differences: string
  /** `{name}` is replaced. */
  buy: string
  /** `{name}` is replaced. */
  added: string
  yes: string
  no: string
  spec: string
}

export interface Product04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the name. `null` hides it. */
  eyebrow?: React.ReactNode
  name?: string
  description?: React.ReactNode
  currency?: string
  locale?: string
  models?: Product04Model[]
  /** The rows of the comparison table. An empty list hides it. */
  specs?: Product04Spec[]
  /** The model chosen at first. Default the first one. */
  defaultModel?: string
  /** Called with the chosen model. Return a promise to keep the button busy until it settles. */
  onAddToCart?: (model: Product04Model) => unknown
  labels?: Partial<Product04Labels>
}

const defaultLabels: Product04Labels = {
  model: 'Model',
  compare: 'Compare the models',
  differences: 'Only show differences',
  buy: 'Order the {name}',
  added: '{name} is in your cart',
  yes: 'Included',
  no: 'Not included',
  spec: 'Specification',
}

const defaultModels: Product04Model[] = [
  {
    id: 'city',
    name: 'Arc City',
    tagline: 'Light and upright, for the daily ride across town.',
    price: 2190,
    image: { src: '/img/gallery-2.png', alt: 'A coastal road the Arc City is made for' },
    stats: [
      { label: 'Range', value: 90, unit: 'km' },
      { label: 'Weight', value: 19.5, unit: 'kg', decimals: 1 },
      { label: 'Charge', value: 3.5, unit: 'h', decimals: 1 },
    ],
  },
  {
    id: 'trail',
    name: 'Arc Trail',
    tagline: 'Suspension front and back, for gravel and the long way home.',
    price: 2890,
    image: { src: '/img/gallery-5.png', alt: 'Misty cliffs the Arc Trail is made for' },
    stats: [
      { label: 'Range', value: 120, unit: 'km' },
      { label: 'Weight', value: 23.8, unit: 'kg', decimals: 1 },
      { label: 'Charge', value: 4.5, unit: 'h', decimals: 1 },
    ],
  },
  {
    id: 'cargo',
    name: 'Arc Cargo',
    tagline: 'A long tail for two kids or a week of shopping.',
    price: 3490,
    image: { src: '/img/gallery-1.png', alt: 'Rolling hills the Arc Cargo is made for' },
    stats: [
      { label: 'Range', value: 140, unit: 'km' },
      { label: 'Weight', value: 32, unit: 'kg', decimals: 1 },
      { label: 'Charge', value: 5, unit: 'h', decimals: 1 },
    ],
  },
]

const defaultSpecs: Product04Spec[] = [
  {
    label: 'Motor',
    values: { city: '250 W hub', trail: '250 W mid drive', cargo: '250 W mid drive' },
  },
  { label: 'Battery', values: { city: '500 Wh', trail: '625 Wh', cargo: '2 × 500 Wh' } },
  { label: 'Gears', values: { city: '8 speed', trail: '12 speed', cargo: '8 speed' } },
  {
    label: 'Brakes',
    values: { city: 'Hydraulic disc', trail: 'Hydraulic disc', cargo: 'Hydraulic disc' },
  },
  { label: 'Suspension', values: { city: false, trail: true, cargo: false } },
  { label: 'Integrated lights', values: { city: true, trail: true, cargo: true } },
  { label: 'Child seat mounts', values: { city: false, trail: false, cargo: true } },
  { label: 'Max load', values: { city: '120 kg', trail: '130 kg', cargo: '200 kg' } },
]

/**
 * One product in a few models, made to be compared: a switch between the models swaps the
 * picture and counts the headline numbers from one model to the next, and a table below puts
 * every specification side by side with the chosen model's column lit. One switch hides the rows
 * where all models agree, so only what tells them apart is left.
 */
function Product04({
  eyebrow = 'Electric bikes',
  name = 'Arc',
  description = 'Three bikes on one frame. Pick the ride, then see exactly what changes.',
  currency = 'USD',
  locale = 'en-US',
  models = defaultModels,
  specs = defaultSpecs,
  defaultModel,
  onAddToCart,
  labels: labelsProp,
  className,
  ...props
}: Product04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [modelId, setModelId] = React.useState(defaultModel ?? models[0]?.id)
  // The model before, so the numbers count from its values rather than from zero.
  const [previousId, setPreviousId] = React.useState(modelId)
  const [onlyDifferences, setOnlyDifferences] = React.useState(false)
  const [adding, setAdding] = React.useState(false)
  const [addedId, setAddedId] = React.useState<string>()
  const model = models.find((m) => m.id === modelId) ?? models[0]
  const previous = models.find((m) => m.id === previousId)
  const money = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  })
  const rows = onlyDifferences
    ? specs.filter((spec) => new Set(models.map((m) => spec.values[m.id])).size > 1)
    : specs

  const choose = (value: string) => {
    if (!value || value === modelId) return
    setPreviousId(modelId)
    setModelId(value)
  }

  const addToCart = async () => {
    if (!model) return
    setAdding(true)
    try {
      await onAddToCart?.(model)
      setAddedId(model.id)
    } finally {
      setAdding(false)
    }
  }

  if (!model) return null
  const added = addedId === model.id

  return (
    <section
      data-slot="block-product-04"
      aria-labelledby={`${id}-name`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-12 @3xl:py-20">
        <div className="flex flex-col gap-6 @3xl:flex-row @3xl:items-end @3xl:justify-between">
          <div className="max-w-xl">
            {eyebrow && <p className="text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>}
            <h2 id={`${id}-name`} className="mt-2 text-balance text-title">
              {name}
            </h2>
            {description && <p className="mt-3 text-pretty text-muted-foreground">{description}</p>}
          </div>
          {models.length > 1 && (
            <SegmentedControl
              aria-label={labels.model}
              value={model.id}
              onValueChange={choose}
              size="lg"
              className="w-full @3xl:w-auto"
              fullWidth
            >
              {models.map((m) => (
                <SegmentedControlItem key={m.id} value={m.id}>
                  {m.name}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          )}
        </div>

        <div className="mt-10 grid gap-8 @3xl:grid-cols-[1.4fr_1fr] @3xl:gap-12">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-muted">
            <img
              key={model.id}
              src={model.image.src}
              alt={model.image.alt}
              className="fade-in-0 zoom-in-105 size-full animate-in object-cover duration-700 motion-reduce:animate-none"
            />
          </div>

          <div className="flex flex-col">
            <p className="font-semibold text-2xl">{model.name}</p>
            {model.tagline && (
              <p className="mt-2 text-pretty text-muted-foreground">{model.tagline}</p>
            )}
            <dl className="mt-8 grid grid-cols-3 divide-x rounded-xl border">
              {model.stats.map((stat, i) => (
                <div key={stat.label} className="flex flex-col gap-1 p-4">
                  <dt className="text-muted-foreground text-xs">{stat.label}</dt>
                  <dd className="font-semibold text-2xl tracking-tight @3xl:text-3xl">
                    <NumberTicker
                      value={stat.value}
                      from={previous?.stats[i]?.value ?? stat.value}
                      decimals={stat.decimals}
                      duration={700}
                      whenVisible={false}
                      locale={locale}
                    />
                    {stat.unit && (
                      <span className="ml-1 font-normal text-muted-foreground text-sm">
                        {stat.unit}
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-8 font-semibold text-3xl tabular-nums">{money.format(model.price)}</p>
            <Button size="lg" className="mt-4" loading={adding} onClick={addToCart}>
              {(added ? labels.added : labels.buy).replace('{name}', model.name)}
            </Button>
            <p role="status" className="sr-only">
              {added ? labels.added.replace('{name}', model.name) : ''}
            </p>
          </div>
        </div>

        {specs.length > 0 && models.length > 0 && (
          <div className="mt-16 @3xl:mt-24">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h3 id={`${id}-compare`} className="font-semibold text-xl">
                {labels.compare}
              </h3>
              <div className="flex items-center gap-3 text-sm">
                <Switch
                  id={`${id}-differences`}
                  checked={onlyDifferences}
                  onCheckedChange={setOnlyDifferences}
                />
                <label htmlFor={`${id}-differences`}>{labels.differences}</label>
              </div>
            </div>
            <Table aria-labelledby={`${id}-compare`} containerClassName="mt-6">
              <TableHeader>
                <TableRow>
                  <TableHead scope="col" className="w-1/4">
                    <span className="sr-only">{labels.spec}</span>
                  </TableHead>
                  {models.map((m) => (
                    <TableHead
                      key={m.id}
                      scope="col"
                      aria-current={m.id === model.id ? 'true' : undefined}
                      className={cn('min-w-32 transition-colors', m.id === model.id && 'bg-muted')}
                    >
                      <button
                        type="button"
                        onClick={() => choose(m.id)}
                        className="relative rounded-sm font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]"
                      >
                        {m.name}
                      </button>
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((spec) => (
                  <TableRow key={spec.label} className="hover:bg-transparent">
                    <TableHead scope="row" className="font-normal text-muted-foreground">
                      {spec.label}
                    </TableHead>
                    {models.map((m) => {
                      const value = spec.values[m.id]
                      return (
                        <TableCell
                          key={m.id}
                          className={cn('transition-colors', m.id === model.id && 'bg-muted')}
                        >
                          {typeof value === 'boolean' ? (
                            <>
                              {value ? (
                                <CheckIcon aria-hidden className="size-4 text-primary" />
                              ) : (
                                <MinusIcon aria-hidden className="size-4 text-muted-foreground" />
                              )}
                              <span className="sr-only">{value ? labels.yes : labels.no}</span>
                            </>
                          ) : (
                            value
                          )}
                        </TableCell>
                      )
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </section>
  )
}

export { Product04 }

'use client'

import { CheckIcon, MinusIcon } from 'lucide-react'
import * as React from 'react'
import { ChipGroup, ChipGroupItem } from '@/components/ui/chip-group'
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

/** `true` a tick, `false` a dash, or a short text like `5 GB`. */
export type MatrixValue = boolean | string

export interface MatrixProduct {
  /** Key for the values in each row. */
  id: string
  name: string
}

export interface MatrixRow {
  feature: string
  /** One value per product id, yours under `us`. A missing one reads as `false`. */
  values: Record<string, MatrixValue>
}

export interface Comparison04Labels {
  /** Over the chips. */
  pick: string
  /** `{count}` and `{max}` become numbers. */
  picked: string
  differences: string
  feature: string
  yes: string
  no: string
  /** Shown when no rival is picked. */
  empty: string
}

export interface Comparison04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** Your product, the column that is always there. Its values sit under `us` in each row. */
  brand?: { name: string }
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The lead under the heading. `null` hides it. */
  description?: React.ReactNode | null
  /** Everyone people might weigh you against. Each becomes a chip. */
  rivals?: MatrixProduct[]
  rows?: MatrixRow[]
  /** The rivals picked at the start. Default the first two. */
  defaultPicked?: string[]
  /** How many rivals fit side by side. Default 3. */
  max?: number
  labels?: Partial<Comparison04Labels>
}

const defaultRivals: MatrixProduct[] = [
  { id: 'notebook', name: 'Notebook' },
  { id: 'tasker', name: 'Tasker' },
  { id: 'ticketly', name: 'Ticketly' },
  { id: 'boardly', name: 'Boardly' },
  { id: 'weekday', name: 'Weekday' },
  { id: 'sheets', name: 'Spreadsheets' },
]

const defaultRows: MatrixRow[] = [
  {
    feature: 'Boards and lists',
    values: {
      us: true,
      notebook: true,
      tasker: true,
      ticketly: true,
      boardly: true,
      weekday: true,
      sheets: false,
    },
  },
  {
    feature: 'Timelines',
    values: {
      us: true,
      notebook: 'Paid',
      tasker: true,
      ticketly: true,
      boardly: 'Paid',
      weekday: true,
      sheets: false,
    },
  },
  {
    feature: 'Docs next to tasks',
    values: {
      us: true,
      notebook: true,
      tasker: false,
      ticketly: 'Add-on',
      boardly: false,
      weekday: 'Basic',
      sheets: false,
    },
  },
  {
    feature: 'Automations a month',
    values: {
      us: 'Unlimited',
      notebook: false,
      tasker: '250',
      ticketly: '1,700',
      boardly: '1,000',
      weekday: '250',
      sheets: false,
    },
  },
  {
    feature: 'Works offline',
    values: {
      us: true,
      notebook: false,
      tasker: false,
      ticketly: false,
      boardly: false,
      weekday: false,
      sheets: true,
    },
  },
  {
    feature: 'Guests free',
    values: {
      us: true,
      notebook: true,
      tasker: false,
      ticketly: false,
      boardly: true,
      weekday: false,
      sheets: true,
    },
  },
  {
    feature: 'SSO on every plan',
    values: {
      us: true,
      notebook: false,
      tasker: false,
      ticketly: false,
      boardly: false,
      weekday: false,
      sheets: false,
    },
  },
  {
    feature: 'Price per seat',
    values: {
      us: '$8',
      notebook: '$10',
      tasker: '$11',
      ticketly: '$8',
      boardly: '$5',
      weekday: '$12',
      sheets: '$0',
    },
  },
]

const defaultLabels: Comparison04Labels = {
  pick: 'Compare with',
  picked: '{count} of {max} picked',
  differences: 'Only show differences',
  feature: 'Feature',
  yes: 'Included',
  no: 'Not included',
  empty: 'Pick a tool above to see it side by side.',
}

function Value({ value, labels }: { value: MatrixValue | undefined; labels: Comparison04Labels }) {
  if (value === true)
    return (
      <>
        <CheckIcon aria-hidden className="mx-auto size-4 text-primary" strokeWidth={3} />
        <span className="sr-only">{labels.yes}</span>
      </>
    )
  if (value === false || value === undefined)
    return (
      <>
        <MinusIcon aria-hidden className="mx-auto size-4 text-muted-foreground/50" />
        <span className="sr-only">{labels.no}</span>
      </>
    )
  return <span className="text-sm">{value}</span>
}

/**
 * A feature matrix that takes on any field of rivals without turning into a wall: chips pick up
 * to `max` of them, and the table shows your column against just those, new columns fading in.
 * A switch hides the rows where everyone shown is the same, so only what sets you apart stays.
 * Narrow, the table scrolls sideways with the feature names held in place.
 */
function Comparison04({
  brand = { name: 'Acme' },
  eyebrow,
  title = 'See how we stack up',
  description = 'Pick the tools you are weighing. The table keeps up.',
  rivals = defaultRivals,
  rows = defaultRows,
  defaultPicked,
  max = 3,
  labels: labelsProp,
  className,
  ...props
}: Comparison04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [picked, setPicked] = React.useState<string[]>(
    () => defaultPicked ?? rivals.slice(0, 2).map((r) => r.id),
  )
  const [onlyDiff, setOnlyDiff] = React.useState(false)

  // Rival order, not pick order, so columns do not jump around as chips change.
  const shown = rivals.filter((r) => picked.includes(r.id))
  const columns = [{ id: 'us', name: brand.name }, ...shown]
  const key = (v: MatrixValue | undefined) => String(v ?? false)
  const visibleRows = onlyDiff
    ? rows.filter((row) => new Set(columns.map((c) => key(row.values[c.id]))).size > 1)
    : rows

  return (
    <section
      data-slot="block-comparison-04"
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

        <div className="mt-10 flex flex-col gap-4 rounded-2xl border bg-card p-4 text-card-foreground @3xl:flex-row @3xl:items-center @3xl:justify-between @3xl:p-5">
          <div className="flex flex-col gap-3">
            <div className="flex items-baseline gap-3">
              <span id={`${id}-pick`} className="font-medium text-sm">
                {labels.pick}
              </span>
              <span aria-live="polite" className="text-caption text-muted-foreground tabular-nums">
                {labels.picked
                  .replace('{count}', String(picked.length))
                  .replace('{max}', String(max))}
              </span>
            </div>
            <ChipGroup
              type="multiple"
              value={picked}
              onValueChange={setPicked}
              aria-labelledby={`${id}-pick`}
            >
              {rivals.map((r) => (
                <ChipGroupItem
                  key={r.id}
                  value={r.id}
                  // Full: the rest wait until one is let go.
                  disabled={!picked.includes(r.id) && picked.length >= max}
                >
                  {r.name}
                </ChipGroupItem>
              ))}
            </ChipGroup>
          </div>
          <div className="flex items-center gap-3">
            <Switch id={`${id}-diff`} checked={onlyDiff} onCheckedChange={setOnlyDiff} />
            <label htmlFor={`${id}-diff`} className="text-sm">
              {labels.differences}
            </label>
          </div>
        </div>

        <Table
          containerClassName="mt-6 rounded-2xl bg-card"
          className="min-w-max"
          aria-labelledby={`${id}-heading`}
        >
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead
                scope="col"
                className="sticky left-0 z-10 h-auto min-w-40 bg-card px-5 py-4 text-muted-foreground"
              >
                {labels.feature}
              </TableHead>
              {columns.map((c) => (
                <TableHead
                  key={c.id}
                  scope="col"
                  className={cn(
                    'h-auto min-w-32 px-4 py-4 text-center font-semibold animate-in fade-in slide-in-from-top-1 motion-reduce:animate-none',
                    c.id === 'us' && 'bg-primary/5 text-primary',
                  )}
                >
                  {c.name}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleRows.map((row) => (
              <TableRow key={row.feature} className="hover:bg-muted/30">
                <TableHead
                  scope="row"
                  className="sticky left-0 z-10 h-auto bg-card px-5 py-3 font-medium"
                >
                  {row.feature}
                </TableHead>
                {columns.map((c) => (
                  <TableCell
                    key={c.id}
                    className={cn(
                      'px-4 py-3 text-center animate-in fade-in motion-reduce:animate-none',
                      c.id === 'us' && 'bg-primary/5 font-semibold',
                    )}
                  >
                    <Value value={row.values[c.id]} labels={labels} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {shown.length === 0 && (
          <p className="mt-4 text-center text-muted-foreground text-sm">{labels.empty}</p>
        )}
      </div>
    </section>
  )
}

export { Comparison04 }

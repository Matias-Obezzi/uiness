'use client'

import * as React from 'react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { FunnelChart, type FunnelChartDatum } from '@/components/ui/funnel-chart'
import { MetricCard } from '@/components/ui/metric-card'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { cn } from '@/lib/utils'

/** The forecast categories, from money in the bank to deals that might happen. */
export type ForecastCategory = 'closed' | 'commit' | 'bestCase' | 'pipeline'

export interface ForecastRep {
  id: string
  name: string
  quota: number
  /** Won so far in the period. */
  closed: number
  /** Open deals the rep is sure of. */
  commit: number
  /** Open deals that could close with luck. */
  bestCase: number
  /** Everything else that is open. */
  pipeline: number
}

export interface ForecastPeriod {
  id: string
  label: string
  reps: ForecastRep[]
  /** Deals that reached each stage, widest first. */
  funnel: FunnelChartDatum[]
}

export interface Crm04Labels {
  period: string
  attainment: string
  /** `{amount}` is replaced. */
  attainmentHint: string
  forecast: string
  forecastHint: string
  bestCase: string
  coverage: string
  coverageHint: string
  categories: Record<ForecastCategory, string>
  quota: string
  team: string
  reps: string
  /** `{percent}` is replaced. */
  ofQuota: string
  /** `{amount}` is replaced. */
  gap: string
  ahead: string
  funnel: string
}

export interface Crm04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode | null
  periods?: ForecastPeriod[]
  defaultPeriod?: string
  currency?: string
  locale?: string
  labels?: Partial<Crm04Labels>
}

const defaultLabels: Crm04Labels = {
  period: 'Period',
  attainment: 'Quota attained',
  attainmentHint: '{amount} closed',
  forecast: 'Forecast',
  forecastHint: 'Closed and commit',
  bestCase: 'Best case',
  coverage: 'Pipeline coverage',
  coverageHint: 'Open deals over the gap',
  categories: { closed: 'Closed', commit: 'Commit', bestCase: 'Best case', pipeline: 'Pipeline' },
  quota: 'Quota',
  team: 'Team forecast',
  reps: 'By rep',
  ofQuota: '{percent} of quota',
  gap: '{amount} to go',
  ahead: 'Quota reached',
  funnel: 'Conversion',
}

const rep = (
  id: string,
  name: string,
  quota: number,
  closed: number,
  commit: number,
  bestCase: number,
  pipeline: number,
): ForecastRep => ({ id, name, quota, closed, commit, bestCase, pipeline })

const defaultPeriods: ForecastPeriod[] = [
  {
    id: 'month',
    label: 'December',
    reps: [
      rep('r1', 'Ana Ruiz', 60000, 41000, 12000, 9000, 22000),
      rep('r2', 'Tom Becker', 50000, 52000, 4000, 6000, 15000),
      rep('r3', 'Priya Natarajan', 70000, 38000, 20000, 14000, 41000),
      rep('r4', 'Sara Okafor', 45000, 19000, 8000, 11000, 26000),
    ],
    funnel: [
      { key: 'lead', label: 'Lead', value: 180 },
      { key: 'qualified', label: 'Qualified', value: 96 },
      { key: 'proposal', label: 'Proposal', value: 41 },
      { key: 'won', label: 'Won', value: 17 },
    ],
  },
  {
    id: 'quarter',
    label: 'Q4',
    reps: [
      rep('r1', 'Ana Ruiz', 180000, 142000, 18000, 16000, 40000),
      rep('r2', 'Tom Becker', 150000, 158000, 6000, 9000, 22000),
      rep('r3', 'Priya Natarajan', 210000, 151000, 31000, 20000, 64000),
      rep('r4', 'Sara Okafor', 135000, 88000, 15000, 18000, 39000),
    ],
    funnel: [
      { key: 'lead', label: 'Lead', value: 540 },
      { key: 'qualified', label: 'Qualified', value: 270 },
      { key: 'proposal', label: 'Proposal', value: 122 },
      { key: 'won', label: 'Won', value: 49 },
    ],
  },
  {
    id: 'year',
    label: '2026',
    reps: [
      rep('r1', 'Ana Ruiz', 720000, 611000, 18000, 16000, 40000),
      rep('r2', 'Tom Becker', 600000, 634000, 6000, 9000, 22000),
      rep('r3', 'Priya Natarajan', 840000, 702000, 31000, 20000, 64000),
      rep('r4', 'Sara Okafor', 540000, 412000, 15000, 18000, 39000),
    ],
    funnel: [
      { key: 'lead', label: 'Lead', value: 2210 },
      { key: 'qualified', label: 'Qualified', value: 1080 },
      { key: 'proposal', label: 'Proposal', value: 470 },
      { key: 'won', label: 'Won', value: 196 },
    ],
  },
]

const categories: ForecastCategory[] = ['closed', 'commit', 'bestCase', 'pipeline']

/** One shade per category, strongest for what is certain. */
const shades: Record<ForecastCategory, string> = {
  closed: 'bg-primary',
  commit: 'bg-primary/60',
  bestCase: 'bg-primary/35',
  pipeline: 'bg-primary/15',
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

const totals = (reps: ForecastRep[]) =>
  reps.reduce(
    (sum, r) => ({
      id: 'team',
      name: '',
      quota: sum.quota + r.quota,
      closed: sum.closed + r.closed,
      commit: sum.commit + r.commit,
      bestCase: sum.bestCase + r.bestCase,
      pipeline: sum.pipeline + r.pipeline,
    }),
    rep('team', '', 0, 0, 0, 0, 0),
  )

/**
 * One bar per forecast: the categories stacked from closed to pipeline, and a tick at the quota.
 * The bar is a picture of the figures written beside it, so it is hidden from screen readers.
 */
function ForecastBar({ data, className }: { data: ForecastRep; className?: string }) {
  const scale =
    Math.max(
      data.quota,
      categories.reduce((sum, c) => sum + data[c], 0),
    ) || 1
  return (
    <div aria-hidden className={cn('relative h-3 rounded-full bg-muted', className)}>
      <div className="flex h-full overflow-hidden rounded-full">
        {categories.map((c) => (
          <div key={c} className={shades[c]} style={{ width: `${(data[c] / scale) * 100}%` }} />
        ))}
      </div>
      <div
        className="absolute -inset-y-1 w-0.5 rounded-full bg-foreground"
        style={{ left: `${(data.quota / scale) * 100}%` }}
      />
    </div>
  )
}

/**
 * A sales forecast against quota. The period switch recomputes everything: how much of the
 * quota is closed, the forecast from closed and committed deals, the best case, how well the
 * open pipeline covers the gap, a team bar split by forecast category, one bar per rep sorted by
 * attainment, and the stage funnel. The funnel sits beside the reps when wide, under them when
 * narrow.
 */
function Crm04({
  title = 'Forecast',
  description = 'Where the team will land against quota.',
  periods = defaultPeriods,
  defaultPeriod,
  currency = 'USD',
  locale = 'en-US',
  labels: labelsProp,
  className,
  ...props
}: Crm04Props) {
  const labels = {
    ...defaultLabels,
    ...labelsProp,
    categories: { ...defaultLabels.categories, ...labelsProp?.categories },
  }
  const headingId = React.useId()
  const [periodId, setPeriodId] = React.useState(defaultPeriod ?? periods[0]?.id ?? '')
  const period = periods.find((p) => p.id === periodId) ?? periods[0]
  const reps = period?.reps ?? []
  const team = totals(reps)

  const money = { style: 'currency', currency, maximumFractionDigits: 0 } as const
  const formatMoney = new Intl.NumberFormat(locale, money)
  const formatCompact = new Intl.NumberFormat(locale, { ...money, notation: 'compact' })
  const formatPercent = new Intl.NumberFormat(locale, { style: 'percent' })
  const share = (value: number, of: number) => (of > 0 ? value / of : 0)
  const gap = Math.max(0, team.quota - team.closed)
  const open = team.commit + team.bestCase + team.pipeline
  const ranked = [...reps].sort((a, b) => share(b.closed, b.quota) - share(a.closed, a.quota))

  return (
    <section
      data-slot="block-crm-04"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 @xl:px-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id={headingId} className="text-heading">
              {title}
            </h2>
            {description && <p className="mt-1 text-muted-foreground text-sm">{description}</p>}
          </div>
          <SegmentedControl
            aria-label={labels.period}
            value={period?.id}
            onValueChange={setPeriodId}
            size="sm"
          >
            {periods.map((p) => (
              <SegmentedControlItem key={p.id} value={p.id}>
                {p.label}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </header>

        <div className="grid gap-4 @xl:grid-cols-2 @4xl:grid-cols-4">
          <MetricCard
            label={labels.attainment}
            value={share(team.closed, team.quota)}
            locale={locale}
            format={{ style: 'percent' }}
            comparison={labels.attainmentHint.replace('{amount}', formatMoney.format(team.closed))}
          />
          <MetricCard
            label={labels.forecast}
            value={team.closed + team.commit}
            locale={locale}
            format={money}
            comparison={labels.forecastHint}
          />
          <MetricCard
            label={labels.bestCase}
            value={team.closed + team.commit + team.bestCase}
            locale={locale}
            format={money}
            comparison={labels.ofQuota.replace(
              '{percent}',
              formatPercent.format(share(team.closed + team.commit + team.bestCase, team.quota)),
            )}
          />
          <MetricCard
            label={labels.coverage}
            value={gap > 0 ? `${(open / gap).toFixed(1)}×` : '—'}
            comparison={labels.coverageHint}
          />
        </div>

        <div className="rounded-xl border bg-card p-4 @3xl:p-6">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-medium">{labels.team}</h3>
            <p className="text-muted-foreground text-sm tabular-nums">
              {labels.quota} {formatMoney.format(team.quota)}
            </p>
          </div>
          <ForecastBar data={team} className="h-4" />
          <ul className="mt-4 grid grid-cols-2 gap-3 text-sm @3xl:grid-cols-4">
            {categories.map((c) => (
              <li key={c} className="flex items-start gap-2">
                <span aria-hidden className={cn('mt-1 size-3 shrink-0 rounded-sm', shades[c])} />
                <span className="grid">
                  <span className="text-muted-foreground">{labels.categories[c]}</span>
                  <span className="font-semibold tabular-nums">{formatMoney.format(team[c])}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid gap-4 @4xl:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="rounded-xl border bg-card p-4 @3xl:p-6">
            <h3 id={`${headingId}-reps`} className="mb-4 font-medium">
              {labels.reps}
            </h3>
            <ol aria-labelledby={`${headingId}-reps`} className="grid gap-5">
              {ranked.map((r) => {
                const toGo = r.quota - r.closed
                return (
                  <li key={r.id} className="grid gap-2">
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback className="text-xs">{initials(r.name)}</AvatarFallback>
                      </Avatar>
                      <span className="min-w-0 flex-1 truncate font-medium text-sm">{r.name}</span>
                      <span className="text-right text-sm tabular-nums">
                        <span className="font-semibold">
                          {labels.ofQuota.replace(
                            '{percent}',
                            formatPercent.format(share(r.closed, r.quota)),
                          )}
                        </span>
                        <span className="block text-muted-foreground text-xs">
                          {toGo > 0
                            ? labels.gap.replace('{amount}', formatCompact.format(toGo))
                            : labels.ahead}
                        </span>
                      </span>
                    </div>
                    <ForecastBar data={r} />
                    <p className="flex flex-wrap gap-x-3 text-muted-foreground text-xs tabular-nums">
                      {categories.map((c) => (
                        <span key={c}>
                          {labels.categories[c]} {formatCompact.format(r[c])}
                        </span>
                      ))}
                      <span>
                        {labels.quota} {formatCompact.format(r.quota)}
                      </span>
                    </p>
                  </li>
                )
              })}
            </ol>
          </div>
          <div className="h-fit rounded-xl border bg-card p-4">
            <h3 className="mb-3 font-medium">{labels.funnel}</h3>
            <FunnelChart data={period?.funnel ?? []} locale={locale} />
          </div>
        </div>
      </div>
    </section>
  )
}

export { Crm04 }

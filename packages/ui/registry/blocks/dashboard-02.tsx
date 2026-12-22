'use client'

import * as React from 'react'
import { FunnelChart } from '@/components/ui/funnel-chart'
import { Gauge } from '@/components/ui/gauge'
import { Kanban, KanbanCard, KanbanColumn, KanbanHandle } from '@/components/ui/kanban'
import { MetricCard } from '@/components/ui/metric-card'
import { cn } from '@/lib/utils'

export interface PipelineStage {
  id: string
  label: string
  /** The chance a deal here closes, from 0 to 1. A stage at 1 counts as won. */
  probability: number
}

export interface PipelineDeal {
  id: string
  company: string
  amount: number
  /** Who owns the deal; the card shows their initials. */
  owner: string
  /** Expected close, as an ISO date. */
  close: string
  /** Id of the stage it starts in. */
  stage: string
}

export interface Dashboard02Labels {
  openPipeline: string
  forecast: string
  won: string
  openDeals: string
  /** Under the forecast: how it is computed. */
  forecastHint: string
  quota: string
  /** `{percent}` is replaced. */
  quotaHint: string
  funnel: string
  board: string
  /** `{count}` is replaced. */
  deals: string
  /** Read out for a card. `{company}`, `{amount}`, `{owner}` and `{close}` are replaced. */
  deal: string
}

export interface Dashboard02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** The columns, from first contact to won. Their order is the funnel's. */
  stages?: PipelineStage[]
  deals?: PipelineDeal[]
  /** The target for won deals. The gauge shows how far along it is. */
  quota?: number
  /** Called when a deal is dropped in another stage. */
  onDealMove?: (dealId: string, stageId: string) => void
  currency?: string
  locale?: string
  labels?: Partial<Dashboard02Labels>
}

const defaultLabels: Dashboard02Labels = {
  openPipeline: 'Open pipeline',
  forecast: 'Weighted forecast',
  won: 'Won this quarter',
  openDeals: 'Open deals',
  forecastHint: 'Each deal times its stage odds',
  quota: 'Quota',
  quotaHint: '{percent} of the quarter target',
  funnel: 'Deals that reached each stage',
  board: 'Deals by stage',
  deals: '{count} deals',
  deal: '{company}, {amount}, owned by {owner}, closing {close}',
}

const defaultStages: PipelineStage[] = [
  { id: 'lead', label: 'Lead', probability: 0.1 },
  { id: 'qualified', label: 'Qualified', probability: 0.3 },
  { id: 'proposal', label: 'Proposal', probability: 0.6 },
  { id: 'negotiation', label: 'Negotiation', probability: 0.8 },
  { id: 'won', label: 'Won', probability: 1 },
]

const defaultDeals: PipelineDeal[] = [
  {
    id: 'd1',
    company: 'Northwind',
    amount: 18000,
    owner: 'Ana Ruiz',
    close: '2026-12-12',
    stage: 'lead',
  },
  {
    id: 'd2',
    company: 'Lumen Labs',
    amount: 7200,
    owner: 'Tom Becker',
    close: '2026-12-20',
    stage: 'lead',
  },
  {
    id: 'd3',
    company: 'Harbor & Co',
    amount: 32000,
    owner: 'Priya Natarajan',
    close: '2027-01-08',
    stage: 'lead',
  },
  {
    id: 'd4',
    company: 'Fieldnote',
    amount: 12500,
    owner: 'Ana Ruiz',
    close: '2026-11-30',
    stage: 'qualified',
  },
  {
    id: 'd5',
    company: 'Atlas Freight',
    amount: 46000,
    owner: 'Leo Martins',
    close: '2026-12-18',
    stage: 'qualified',
  },
  {
    id: 'd6',
    company: 'Pinecone',
    amount: 9800,
    owner: 'Sara Okafor',
    close: '2026-11-22',
    stage: 'proposal',
  },
  {
    id: 'd7',
    company: 'Orbital',
    amount: 27500,
    owner: 'Tom Becker',
    close: '2026-12-02',
    stage: 'proposal',
  },
  {
    id: 'd8',
    company: 'Kestrel Bank',
    amount: 64000,
    owner: 'Priya Natarajan',
    close: '2026-11-28',
    stage: 'negotiation',
  },
  {
    id: 'd9',
    company: 'Mosaic',
    amount: 15000,
    owner: 'Leo Martins',
    close: '2026-11-10',
    stage: 'won',
  },
  {
    id: 'd10',
    company: 'Brightline',
    amount: 38000,
    owner: 'Sara Okafor',
    close: '2026-10-29',
    stage: 'won',
  },
]

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

const groupDeals = (stages: PipelineStage[], deals: PipelineDeal[]) =>
  Object.fromEntries(
    stages.map((stage) => [
      stage.id,
      deals.filter((deal) => deal.stage === stage.id).map((deal) => deal.id),
    ]),
  )

/**
 * A sales pipeline: a board of deals by stage, and everything that depends on where they sit.
 * Dropping a deal in another column (by pointer from its grip, or with Space and the arrow keys)
 * recomputes the column totals, the open and weighted figures, the funnel and the quota gauge at
 * once. The board scrolls sideways; the funnel and gauge sit beside it when wide, under it when
 * narrow.
 */
function Dashboard02({
  title = 'Pipeline',
  description = 'Drag a deal to another stage and the numbers follow.',
  stages = defaultStages,
  deals = defaultDeals,
  quota = 120000,
  onDealMove,
  currency = 'USD',
  locale = 'en-US',
  labels: labelsProp,
  className,
  ...props
}: Dashboard02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const [groups, setGroups] = React.useState(() => groupDeals(stages, deals))

  const byId = new Map(deals.map((deal) => [deal.id, deal]))
  const stageDeals = (id: string) => (groups[id] ?? []).flatMap((dealId) => byId.get(dealId) ?? [])
  const total = (list: PipelineDeal[]) => list.reduce((sum, deal) => sum + deal.amount, 0)

  let open = 0
  let forecast = 0
  let won = 0
  let openCount = 0
  for (const stage of stages) {
    const list = stageDeals(stage.id)
    if (stage.probability >= 1) won += total(list)
    else {
      open += total(list)
      forecast += total(list) * stage.probability
      openCount += list.length
    }
  }
  // A deal that reached a later stage also passed every earlier one.
  const funnel = stages.map((stage, i) => ({
    key: stage.id,
    label: stage.label,
    value: stages.slice(i).reduce((sum, s) => sum + (groups[s.id]?.length ?? 0), 0),
  }))

  const money = { style: 'currency', currency, maximumFractionDigits: 0 } as const
  const formatMoney = new Intl.NumberFormat(locale, money)
  const formatCompact = new Intl.NumberFormat(locale, { ...money, notation: 'compact' })
  const formatDate = new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
  const percent = quota > 0 ? (won / quota) * 100 : 0

  return (
    <section
      data-slot="block-dashboard-02"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 @xl:px-6">
        <header>
          <h2 id={headingId} className="text-heading">
            {title}
          </h2>
          {description && <p className="mt-1 text-muted-foreground text-sm">{description}</p>}
        </header>

        <div className="grid gap-4 @xl:grid-cols-2 @4xl:grid-cols-4">
          <MetricCard label={labels.openPipeline} value={open} locale={locale} format={money} />
          <MetricCard
            label={labels.forecast}
            value={Math.round(forecast)}
            locale={locale}
            format={money}
            comparison={labels.forecastHint}
          />
          <MetricCard label={labels.won} value={won} locale={locale} format={money} />
          <MetricCard label={labels.openDeals} value={openCount} locale={locale} />
        </div>

        <div className="grid gap-4 @5xl:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="min-w-0 rounded-xl border bg-card p-4">
            <h3 className="mb-3 font-medium">{labels.board}</h3>
            <Kanban
              groups={groups}
              order={stages.map((stage) => stage.id)}
              withHandle
              onChange={(next, change) => {
                setGroups(next)
                if (change.from.containerId !== change.to.containerId) {
                  onDealMove?.(change.id, change.to.containerId)
                }
              }}
              className="gap-3 pb-2"
            >
              {(stageId, ids) => {
                const stage = stages.find((s) => s.id === stageId)
                const list = ids.flatMap((id) => byId.get(id) ?? [])
                return (
                  <KanbanColumn
                    key={stageId}
                    id={stageId}
                    className="w-56"
                    title={
                      <span className="flex items-baseline justify-between gap-2">
                        <span>{stage?.label}</span>
                        <span className="font-normal normal-case tabular-nums tracking-normal">
                          {labels.deals.replace('{count}', String(list.length))} ·{' '}
                          {formatCompact.format(total(list))}
                        </span>
                      </span>
                    }
                  >
                    {list.map((deal) => (
                      <KanbanCard
                        key={deal.id}
                        id={deal.id}
                        aria-label={labels.deal
                          .replace('{company}', deal.company)
                          .replace('{amount}', formatMoney.format(deal.amount))
                          .replace('{owner}', deal.owner)
                          .replace('{close}', formatDate.format(new Date(deal.close)))}
                        className="items-center"
                      >
                        <KanbanHandle className="relative -ml-1 pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5" />
                        <div className="grid min-w-0 flex-1 gap-1">
                          <span className="truncate font-medium">{deal.company}</span>
                          <span className="flex items-center justify-between gap-2 text-muted-foreground text-xs">
                            <span className="font-semibold text-foreground tabular-nums">
                              {formatMoney.format(deal.amount)}
                            </span>
                            <span>{formatDate.format(new Date(deal.close))}</span>
                          </span>
                        </div>
                        <span
                          aria-hidden
                          title={deal.owner}
                          className="grid size-7 shrink-0 place-items-center rounded-full bg-muted font-medium text-[0.6875rem]"
                        >
                          {initials(deal.owner)}
                        </span>
                      </KanbanCard>
                    ))}
                  </KanbanColumn>
                )
              }}
            </Kanban>
          </div>

          <div className="grid gap-4 @xl:grid-cols-2 @5xl:grid-cols-1 @5xl:content-start">
            <div className="flex flex-col items-center gap-2 rounded-xl border bg-card p-4">
              <h3 className="self-start font-medium">{labels.quota}</h3>
              <Gauge
                value={percent}
                max={100}
                needle
                label={labels.quota}
                formatValue={(value) => `${Math.round(value)}%`}
                thresholds={[
                  { value: 0, color: 'var(--chart-4)' },
                  { value: 50, color: 'var(--chart-3)' },
                  { value: 85, color: 'var(--chart-2)' },
                ]}
              />
              <p className="text-muted-foreground text-sm">
                {labels.quotaHint.replace('{percent}', `${Math.round(percent)}%`)} ·{' '}
                {formatMoney.format(quota)}
              </p>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <h3 className="mb-3 font-medium">{labels.funnel}</h3>
              <FunnelChart data={funnel} locale={locale} />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export { Dashboard02 }

'use client'

import {
  ArrowDownRightIcon,
  ArrowUpRightIcon,
  ChevronRightIcon,
  DownloadIcon,
  type LucideIcon,
  PlusIcon,
  Share2Icon,
} from 'lucide-react'
import { ToggleGroup as ToggleGroupPrimitive } from 'radix-ui'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { addDays, type DateRange, startOfDay } from '@/components/ui/calendar'
import { DateRangePicker } from '@/components/ui/date-range-picker'
import { NumberTicker } from '@/components/ui/number-ticker'
import { Sparkline } from '@/components/ui/sparkline'
import { cn } from '@/lib/utils'

export interface DashboardKpi {
  /** Unique, used as the key and the picked value. */
  id: string
  label: string
  value: number
  /** How the value reads, like `{ style: 'currency', currency: 'USD' }`. Whole numbers otherwise. */
  format?: Intl.NumberFormatOptions
  /** Change against the previous period as a fraction: `0.12` is up 12%. */
  delta?: number
  /** For metrics where down is good, like refunds: a fall shows green. */
  lowerIsBetter?: boolean
  /** Recent values for the small line. */
  trend?: number[]
}

export interface DashboardAction {
  label: string
  icon?: LucideIcon
  href?: string
  onClick?: () => void
  primary?: boolean
}

export interface PageHeader03Labels {
  breadcrumb: string
  metrics: string
  /** Read after each change, for screen readers. */
  vsPrevious: string
}

export interface PageHeader03Props
  extends Omit<React.ComponentProps<'section'>, 'title' | 'children'> {
  breadcrumbs?: { label: string; href: string }[]
  title?: string
  /** A badge beside the title with a pulsing dot. `null` hides it. */
  status?: string | null
  /** A short line under the title, like when the data last updated. */
  description?: React.ReactNode | null
  /** The period, when you control it. */
  range?: DateRange
  defaultRange?: DateRange
  onRangeChange?: (range: DateRange) => void
  /** The metric chips. A function gets the period, so the numbers can follow the picker. */
  kpis?: DashboardKpi[] | ((range: DateRange) => DashboardKpi[])
  /** The picked metric, when you control it. */
  metric?: string
  onMetricChange?: (id: string) => void
  actions?: DashboardAction[]
  locale?: string
  labels?: Partial<PageHeader03Labels>
  /** What sits under the header. A function gets the period and the picked metric. */
  children?:
    | React.ReactNode
    | ((context: { range: DateRange; kpi: DashboardKpi | undefined }) => React.ReactNode)
}

const defaultLabels: PageHeader03Labels = {
  breadcrumb: 'Breadcrumb',
  metrics: 'Key metrics',
  vsPrevious: 'vs the previous period',
}

const defaultActions: DashboardAction[] = [
  { label: 'Export', icon: DownloadIcon },
  { label: 'Share', icon: Share2Icon },
  { label: 'New report', icon: PlusIcon, primary: true },
]

const DAY = 86_400_000

/** A repeatable wobble, so the same period always shows the same demo numbers. */
const wave = (seed: number) => {
  const x = Math.sin(seed * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

/** Demo numbers that scale with the length of the period, so picking a range visibly moves them. */
function demoKpis({ from, to }: DateRange): DashboardKpi[] {
  const days = from && to ? Math.round((to.getTime() - from.getTime()) / DAY) + 1 : 30
  const points = Math.min(Math.max(days, 7), 24)
  const series = (base: number, seed: number) =>
    Array.from({ length: points }, (_, i) => base * (0.8 + 0.4 * wave(seed + i) + i / points / 3))
  return [
    {
      id: 'revenue',
      label: 'Revenue',
      value: Math.round(days * 1480 * (0.9 + wave(days) * 0.2)),
      format: { style: 'currency', currency: 'USD', maximumFractionDigits: 0 },
      delta: 0.04 + wave(days + 1) * 0.12,
      trend: series(1480, days),
    },
    {
      id: 'orders',
      label: 'Orders',
      value: Math.round(days * 23 * (0.9 + wave(days + 2) * 0.2)),
      delta: wave(days + 3) * 0.16 - 0.05,
      trend: series(23, days + 7),
    },
    {
      id: 'conversion',
      label: 'Conversion',
      value: 0.028 + wave(days + 4) * 0.012,
      format: { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 },
      delta: wave(days + 5) * 0.1 - 0.02,
      trend: series(3, days + 13),
    },
    {
      id: 'refunds',
      label: 'Refund rate',
      value: 0.012 + wave(days + 6) * 0.008,
      format: { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 },
      delta: wave(days + 8) * 0.1 - 0.07,
      lowerIsBetter: true,
      trend: series(1.2, days + 21),
    },
  ]
}

/**
 * A dashboard header: breadcrumbs, a title with a live badge, a period picker and actions,
 * over a row of metric chips. Each chip shows the value, the change against the previous
 * period and a small line; pick one to choose what the page below charts. Pick another period
 * and the numbers count to their new values.
 */
function PageHeader03({
  breadcrumbs = [
    { label: 'Acme', href: '#' },
    { label: 'Analytics', href: '#' },
  ],
  title = 'Store overview',
  status = 'Live',
  description = 'Sales across every channel. Updated 2 minutes ago.',
  range: rangeProp,
  defaultRange,
  onRangeChange,
  kpis = demoKpis,
  metric: metricProp,
  onMetricChange,
  actions = defaultActions,
  locale,
  labels: labelsProp,
  children,
  className,
  ...props
}: PageHeader03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const [uncontrolledRange, setUncontrolledRange] = React.useState<DateRange>(() => {
    if (defaultRange) return defaultRange
    const today = startOfDay(new Date())
    return { from: addDays(today, -29), to: today }
  })
  const range = rangeProp ?? uncontrolledRange
  const list = typeof kpis === 'function' ? kpis(range) : kpis
  const [uncontrolledMetric, setUncontrolledMetric] = React.useState(list[0]?.id ?? '')
  const metric = metricProp ?? uncontrolledMetric
  const kpi = list.find((k) => k.id === metric) ?? list[0]
  const percent = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 1,
    signDisplay: 'exceptZero',
  })

  const body =
    typeof children === 'function' ? (
      children({ range, kpi })
    ) : children === undefined ? (
      <DemoContent kpi={kpi} locale={locale} />
    ) : (
      children
    )

  return (
    <section
      data-slot="block-page-header-03"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <header className="mx-auto max-w-6xl px-6 pt-8">
        {breadcrumbs.length > 0 && (
          <nav aria-label={labels.breadcrumb} className="mb-3">
            <ol className="flex flex-wrap items-center gap-1 text-muted-foreground text-sm">
              {breadcrumbs.map((crumb) => (
                <li key={crumb.label} className="flex items-center gap-1">
                  <a
                    href={crumb.href}
                    className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] rounded-sm outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {crumb.label}
                  </a>
                  <ChevronRightIcon aria-hidden className="size-3.5 opacity-60" />
                </li>
              ))}
            </ol>
          </nav>
        )}

        <div className="flex flex-col gap-4 @4xl:flex-row @4xl:items-end @4xl:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 id={headingId} className="text-title">
                {title}
              </h1>
              {status && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-medium text-emerald-700 text-xs dark:text-emerald-300">
                  <span aria-hidden className="relative flex size-2">
                    <span className="absolute inline-flex size-full rounded-full bg-emerald-500 opacity-75 motion-safe:animate-ping" />
                    <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                  </span>
                  {status}
                </span>
              )}
            </div>
            {description != null && <p className="mt-1.5 text-muted-foreground">{description}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <DateRangePicker
              value={range}
              onValueChange={(next) => {
                if (rangeProp === undefined) setUncontrolledRange(next)
                onRangeChange?.(next)
              }}
              locale={locale}
              className="w-auto"
            />
            {actions.map(({ label, icon: Icon, href, onClick, primary }) => {
              const content = (
                <>
                  {Icon && <Icon aria-hidden />}
                  {label}
                </>
              )
              const variant = primary ? 'default' : 'outline'
              return href ? (
                <Button key={label} asChild variant={variant}>
                  <a href={href}>{content}</a>
                </Button>
              ) : (
                <Button key={label} variant={variant} onClick={onClick}>
                  {content}
                </Button>
              )
            })}
          </div>
        </div>

        {list.length > 0 && (
          <ToggleGroupPrimitive.Root
            type="single"
            value={kpi?.id ?? ''}
            // Picking the open chip again would clear it: one metric always stays picked.
            onValueChange={(next) => {
              if (!next) return
              if (metricProp === undefined) setUncontrolledMetric(next)
              onMetricChange?.(next)
            }}
            aria-label={labels.metrics}
            className="mt-6 grid grid-cols-1 gap-3 @md:grid-cols-2 @4xl:grid-cols-4"
          >
            {list.map((item) => {
              const good = (item.delta ?? 0) >= 0 !== !!item.lowerIsBetter
              const Arrow = (item.delta ?? 0) >= 0 ? ArrowUpRightIcon : ArrowDownRightIcon
              return (
                <ToggleGroupPrimitive.Item
                  key={item.id}
                  value={item.id}
                  data-slot="page-header-kpi"
                  className="group/kpi relative flex min-w-0 flex-col gap-1 rounded-xl border bg-card p-4 text-left shadow-xs outline-none transition-[border-color,box-shadow,background-color] duration-(--duration-normal,200ms) hover:bg-accent/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=on]:border-primary data-[state=on]:shadow-md data-[state=on]:ring-1 data-[state=on]:ring-primary motion-reduce:transition-none"
                >
                  <span className="text-muted-foreground text-sm">{item.label}</span>
                  <span className="flex items-end justify-between gap-3">
                    <span className="min-w-0">
                      <NumberTicker
                        value={item.value}
                        format={item.format ?? {}}
                        locale={locale}
                        duration={700}
                        className="block truncate font-semibold text-2xl tabular-nums tracking-tight"
                      />
                      {item.delta !== undefined && (
                        <span
                          className={cn(
                            'mt-1 inline-flex items-center gap-0.5 font-medium text-xs',
                            good
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-red-700 dark:text-red-400',
                          )}
                        >
                          <Arrow aria-hidden className="size-3.5" />
                          {percent.format(item.delta)}
                          <span className="sr-only"> {labels.vsPrevious}</span>
                        </span>
                      )}
                    </span>
                    {item.trend && item.trend.length > 1 && (
                      <Sparkline
                        aria-hidden
                        data={item.trend}
                        width={72}
                        height={32}
                        markers={[]}
                        color={good ? 'var(--chart-2)' : 'var(--destructive)'}
                        className="shrink-0 opacity-70 transition-opacity group-data-[state=on]/kpi:opacity-100"
                      />
                    )}
                  </span>
                </ToggleGroupPrimitive.Item>
              )
            })}
          </ToggleGroupPrimitive.Root>
        )}
      </header>

      <div className="mx-auto max-w-6xl px-6 py-6">{body}</div>
    </section>
  )
}

/** A big line for the picked metric and some cards, so picking a chip visibly does something. */
function DemoContent({ kpi, locale }: { kpi: DashboardKpi | undefined; locale?: string }) {
  return (
    <div className="grid gap-3 @3xl:grid-cols-3">
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 @3xl:col-span-2">
        <span className="font-medium text-sm">{kpi?.label}</span>
        {kpi?.trend && (
          <Sparkline
            key={kpi.id}
            data={kpi.trend}
            variant="area"
            height={160}
            markers={['max', 'last']}
            tooltip
            locale={locale}
          />
        )}
      </div>
      <div className="grid gap-3">
        {Array.from({ length: 2 }, (_, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: placeholders without identity
            key={i}
            className="flex flex-col gap-2.5 rounded-xl border bg-card p-4"
          >
            <span className="h-3 w-2/5 rounded-full bg-muted" />
            <span className="h-2.5 w-full rounded-full bg-muted/70" />
            <span className="h-2.5 w-4/5 rounded-full bg-muted/70" />
          </div>
        ))}
      </div>
    </div>
  )
}

export { PageHeader03 }

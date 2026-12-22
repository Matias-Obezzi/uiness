'use client'

import { PauseIcon, PlayIcon } from 'lucide-react'
import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Gauge } from '@/components/ui/gauge'
import { HeatmapChart } from '@/components/ui/heatmap-chart'
import { LineChart } from '@/components/ui/line-chart'
import { Sparkline } from '@/components/ui/sparkline'
import { useInView } from '@/hooks/use-in-view'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export type ServiceStatus = 'up' | 'degraded' | 'down'

export interface ObservedService {
  id: string
  name: string
  status: ServiceStatus
  /** Typical p95 latency in milliseconds; the live line wanders around it. */
  latency: number
  /** Share of requests that failed, from 0 to 1. */
  errorRate: number
  /** p95 latency per column of `hours`, in milliseconds. */
  hourly: number[]
}

export type IncidentSeverity = 'critical' | 'major' | 'minor'
export type IncidentState = 'investigating' | 'monitoring' | 'resolved'

export interface ObservedIncident {
  id: string
  /** Id of the service it hit. */
  service: string
  title: string
  /** When, as shown, like "14:02". */
  time: string
  severity: IncidentSeverity
  state: IncidentState
}

export interface Dashboard04Labels {
  live: string
  pause: string
  resume: string
  services: string
  statuses: Record<ServiceStatus, string>
  /** `{count}` is replaced with how many services are not up. */
  summary: string
  allClear: string
  errors: string
  latency: string
  /** Title of the live chart. `{service}` is replaced. */
  latencyOf: string
  errorBudget: string
  /** `{slo}` is replaced. */
  sloHint: string
  heatmap: string
  /** `{service}` is replaced. */
  incidents: string
  severities: Record<IncidentSeverity, string>
  states: Record<IncidentState, string>
  noIncidents: string
}

export interface Dashboard04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode | null
  services?: ObservedService[]
  /** Newest first. */
  incidents?: ObservedIncident[]
  /** Names of the heatmap columns, one per value of each service's `hourly`. */
  hours?: string[]
  /** The availability target, like 0.999. The error budget is what it leaves to fail. */
  slo?: number
  /** Milliseconds between live points. Default 2000. */
  interval?: number
  locale?: string
  labels?: Partial<Dashboard04Labels>
}

const defaultLabels: Dashboard04Labels = {
  live: 'Live',
  pause: 'Pause live data',
  resume: 'Resume live data',
  services: 'Services',
  statuses: { up: 'Operational', degraded: 'Degraded', down: 'Down' },
  summary: '{count} need attention',
  allClear: 'All systems operational',
  errors: 'errors',
  latency: 'p95 latency',
  latencyOf: '{service} · p95 latency',
  errorBudget: 'Error budget left',
  sloHint: 'Against a {slo} target',
  heatmap: 'p95 latency by hour of day, ms',
  incidents: 'Incidents · {service}',
  severities: { critical: 'Critical', major: 'Major', minor: 'Minor' },
  states: { investigating: 'Investigating', monitoring: 'Monitoring', resolved: 'Resolved' },
  noIncidents: 'No incidents in the last 24 hours.',
}

const defaultHours = Array.from({ length: 12 }, (_, i) => String(i * 2))

/** A day of hourly p95s: a quiet night, a busy afternoon, and `spike` added at one hour. */
const day = (base: number, spike = 0, at = 7) =>
  defaultHours.map(
    (_, i) =>
      Math.round(base * (0.75 + 0.45 * Math.sin(((i - 3) * Math.PI) / 12) ** 2)) +
      (i === at ? spike : 0),
  )

const defaultServices: ObservedService[] = [
  { id: 'api', name: 'API', status: 'up', latency: 142, errorRate: 0.0003, hourly: day(140) },
  {
    id: 'checkout',
    name: 'Checkout',
    status: 'degraded',
    latency: 480,
    errorRate: 0.0021,
    hourly: day(260, 540, 9),
  },
  { id: 'search', name: 'Search', status: 'up', latency: 96, errorRate: 0.0001, hourly: day(90) },
  {
    id: 'auth',
    name: 'Auth',
    status: 'up',
    latency: 64,
    errorRate: 0.0002,
    hourly: day(60, 90, 4),
  },
  {
    id: 'media',
    name: 'Media',
    status: 'down',
    latency: 1250,
    errorRate: 0.084,
    hourly: day(320, 1400, 11),
  },
  { id: 'jobs', name: 'Jobs', status: 'up', latency: 210, errorRate: 0.0006, hourly: day(200) },
]

const defaultIncidents: ObservedIncident[] = [
  {
    id: 'i5',
    service: 'media',
    title: 'Image resizer out of memory',
    time: '22:41',
    severity: 'critical',
    state: 'investigating',
  },
  {
    id: 'i4',
    service: 'checkout',
    title: 'Payment provider timeouts',
    time: '18:12',
    severity: 'major',
    state: 'monitoring',
  },
  {
    id: 'i3',
    service: 'checkout',
    title: 'Slow tax lookups',
    time: '09:30',
    severity: 'minor',
    state: 'resolved',
  },
  {
    id: 'i2',
    service: 'auth',
    title: 'Token refresh retries',
    time: '08:05',
    severity: 'minor',
    state: 'resolved',
  },
  {
    id: 'i1',
    service: 'media',
    title: 'CDN purge backlog',
    time: '02:47',
    severity: 'major',
    state: 'resolved',
  },
]

const statusDot: Record<ServiceStatus, string> = {
  up: 'bg-emerald-500',
  degraded: 'bg-amber-400',
  down: 'bg-destructive',
}

const severityDot: Record<IncidentSeverity, string> = {
  critical: 'bg-destructive',
  major: 'bg-amber-400',
  minor: 'bg-muted-foreground',
}

/** How many points the live line keeps. */
const WINDOW = 30

/**
 * A made-up latency at tick `t` that wanders around the service's typical value: two waves at
 * odd speeds, no randomness, so the server and the browser draw the same first frame.
 */
const latencyAt = (service: ObservedService, t: number) => {
  const k = service.id.length
  const wobble = service.status === 'up' ? 0.12 : 0.3
  return Math.round(
    service.latency * (1 + wobble * Math.sin(t / 2.3 + k) + 0.06 * Math.sin(t * 1.7 + k)),
  )
}

/**
 * An on-call view: a health grid of services with their live latency, a chart and error budget
 * for the picked one, a heatmap of the day's latency, and its incidents as a timeline. Points
 * arrive every couple of seconds while the block is on screen; a button pauses them, and they
 * start paused under reduced motion. The grid goes from two to three to six across; the chart
 * and budget, then the heatmap and incidents, sit side by side when there is room.
 */
function Dashboard04({
  title = 'Production',
  description = 'Last 24 hours, us-east.',
  services = defaultServices,
  incidents = defaultIncidents,
  hours = defaultHours,
  slo = 0.999,
  interval = 2000,
  locale = 'en-US',
  labels: labelsProp,
  className,
  ...props
}: Dashboard04Props) {
  const labels = {
    ...defaultLabels,
    ...labelsProp,
    statuses: { ...defaultLabels.statuses, ...labelsProp?.statuses },
    severities: { ...defaultLabels.severities, ...labelsProp?.severities },
    states: { ...defaultLabels.states, ...labelsProp?.states },
  }
  const headingId = React.useId()
  const incidentsId = React.useId()
  const rootRef = React.useRef<HTMLDivElement>(null)
  const inView = useInView(rootRef, { once: false })
  const reduced = useReducedMotion()
  // Until the reader picks, reduced motion decides.
  const [paused, setPaused] = React.useState<boolean | null>(null)
  const stopped = paused ?? reduced
  const [tick, setTick] = React.useState(WINDOW)
  const [selectedId, setSelectedId] = React.useState(
    () => (services.find((s) => s.status !== 'up') ?? services[0])?.id,
  )
  const selected = services.find((s) => s.id === selectedId) ?? services[0]

  React.useEffect(() => {
    if (stopped || !inView) return
    const id = setInterval(() => setTick((t) => t + 1), interval)
    return () => clearInterval(id)
  }, [stopped, inView, interval])

  const ticks = Array.from({ length: WINDOW }, (_, i) => tick - WINDOW + 1 + i)
  const troubled = services.filter((s) => s.status !== 'up').length
  const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 2 })
  const budgetLeft = selected
    ? Math.max(0, 1 - selected.errorRate / Math.max(1 - slo, Number.EPSILON)) * 100
    : 0
  const shownIncidents = incidents.filter((i) => i.service === selected?.id)
  const heat = services.map((s) => ({
    service: s.name,
    ...Object.fromEntries(hours.map((h, i) => [h, s.hourly[i]])),
  }))

  return (
    <section
      data-slot="block-dashboard-04"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div ref={rootRef} className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-10 @xl:px-6">
        <header className="mb-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id={headingId} className="text-heading">
              {title}
            </h2>
            {description && <p className="mt-1 text-muted-foreground text-sm">{description}</p>}
          </div>
          <div className="flex items-center gap-3">
            <p className="flex items-center gap-2 text-sm">
              <span
                aria-hidden
                className={cn('size-2 rounded-full', troubled ? 'bg-amber-400' : 'bg-emerald-500')}
              />
              {troubled ? labels.summary.replace('{count}', String(troubled)) : labels.allClear}
            </p>
            <Button
              variant="outline"
              size="sm"
              aria-label={stopped ? labels.resume : labels.pause}
              onClick={() => setPaused(!stopped)}
            >
              <span aria-hidden className="relative flex size-2">
                {!stopped && (
                  <span className="absolute inset-0 animate-ping rounded-full bg-emerald-500 opacity-60 motion-reduce:hidden" />
                )}
                <span
                  className={cn(
                    'relative size-2 rounded-full',
                    stopped ? 'bg-muted-foreground' : 'bg-emerald-500',
                  )}
                />
              </span>
              {labels.live}
              {stopped ? <PlayIcon /> : <PauseIcon />}
            </Button>
          </div>
        </header>

        <ul
          aria-label={labels.services}
          className="grid grid-cols-2 gap-3 @2xl:grid-cols-3 @5xl:grid-cols-6"
        >
          {services.map((s) => (
            <li key={s.id} className="flex">
              <button
                type="button"
                aria-pressed={s.id === selected?.id}
                onClick={() => setSelectedId(s.id)}
                className={cn(
                  'flex min-w-0 flex-1 flex-col gap-2 rounded-xl border bg-card p-3 text-left outline-none transition-colors',
                  'hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50',
                  'aria-pressed:border-ring aria-pressed:bg-accent',
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium text-sm">{s.name}</span>
                  <span className="flex items-center gap-1.5 text-muted-foreground text-xs">
                    <span aria-hidden className={cn('size-2 rounded-full', statusDot[s.status])} />
                    <span className="@max-xl:sr-only">{labels.statuses[s.status]}</span>
                  </span>
                </span>
                <span className="flex items-baseline justify-between gap-2 text-xs">
                  <span>
                    <span className="font-semibold text-base tabular-nums">
                      {latencyAt(s, tick)}
                    </span>{' '}
                    <span className="text-muted-foreground">ms</span>
                  </span>
                  <span
                    className={cn(
                      'tabular-nums',
                      s.errorRate > 1 - slo ? 'text-destructive' : 'text-muted-foreground',
                    )}
                  >
                    {percent.format(s.errorRate)} {labels.errors}
                  </span>
                </span>
                <Sparkline
                  aria-hidden
                  data={ticks.map((t) => latencyAt(s, t))}
                  animate={false}
                  height={24}
                  color={s.status === 'up' ? 'var(--chart-2)' : 'var(--destructive)'}
                />
              </button>
            </li>
          ))}
        </ul>

        {selected && (
          <div className="grid gap-4 @3xl:grid-cols-[minmax(0,1fr)_16rem]">
            <div className="min-w-0 rounded-xl border bg-card p-4">
              <h3 className="mb-3 font-medium">
                {labels.latencyOf.replace('{service}', selected.name)}
              </h3>
              <LineChart
                area
                curve="monotone"
                data={ticks.map((t) => ({ t, latency: latencyAt(selected, t) }))}
                x="t"
                xFormat={(t) => `${(Number(t) - tick) * (interval / 1000)}s`}
                yFormat={(v) => `${v} ms`}
                series={[{ key: 'latency', label: labels.latency }]}
                locale={locale}
                height={200}
              />
            </div>
            <div className="flex flex-col items-center justify-center gap-2 rounded-xl border bg-card p-4">
              <h3 className="self-start font-medium">{labels.errorBudget}</h3>
              <Gauge
                variant="ring"
                value={budgetLeft}
                label={labels.errorBudget}
                formatValue={(v) => `${Math.round(v)}%`}
                size={150}
                thresholds={[
                  { value: 0, color: 'var(--destructive)' },
                  { value: 25, color: 'var(--chart-4)' },
                  { value: 50, color: 'var(--chart-2)' },
                ]}
              />
              <p className="text-muted-foreground text-sm">
                {labels.sloHint.replace('{slo}', percent.format(slo))}
              </p>
            </div>
          </div>
        )}

        <div className="grid gap-4 @4xl:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 rounded-xl border bg-card p-4">
            <h3 className="mb-3 font-medium">{labels.heatmap}</h3>
            <HeatmapChart
              data={heat}
              x="service"
              columns={hours.map((h) => ({ key: h }))}
              color="var(--destructive)"
              locale={locale}
            />
          </div>
          <div className="rounded-xl border bg-card p-4">
            <h3 id={incidentsId} className="mb-3 font-medium">
              {labels.incidents.replace('{service}', selected?.name ?? '')}
            </h3>
            {shownIncidents.length === 0 ? (
              <p className="py-6 text-center text-muted-foreground text-sm">{labels.noIncidents}</p>
            ) : (
              <ol aria-labelledby={incidentsId} className="relative ml-1 border-l">
                {shownIncidents.map((incident) => (
                  <li key={incident.id} className="relative pb-4 pl-5 last:pb-0">
                    <span
                      aria-hidden
                      className={cn(
                        'absolute top-1.5 -left-[5px] size-2.5 rounded-full ring-4 ring-card',
                        severityDot[incident.severity],
                      )}
                    />
                    <p className="flex flex-wrap items-center gap-x-2 text-muted-foreground text-xs">
                      <time className="tabular-nums">{incident.time}</time>
                      <span>{labels.severities[incident.severity]}</span>
                    </p>
                    <p className="mt-0.5 font-medium text-sm">{incident.title}</p>
                    <Badge
                      variant={incident.state === 'resolved' ? 'outline' : 'secondary'}
                      className="mt-1.5"
                    >
                      {labels.states[incident.state]}
                    </Badge>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export { Dashboard04 }

'use client'

import { AlertTriangleIcon, CheckCircle2Icon, XCircleIcon } from 'lucide-react'
import * as React from 'react'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import {
  UptimeCard,
  type UptimeDay,
  type UptimeService,
  type UptimeStatus,
} from '@/components/ui/uptime-card'
import { cn } from '@/lib/utils'

export interface StatusComponentGroup {
  name: string
  /** The components in the group. The last day of each strip is how it is doing now. */
  services: UptimeService[]
}

export type StatusIncidentImpact = 'minor' | 'major' | 'maintenance'

export interface StatusIncidentNote {
  title: string
  impact?: StatusIncidentImpact
  /** When, as shown, like "14:02 UTC". */
  time?: string
  summary?: string
}

export interface StatusHistoryDay {
  /** The day, as shown, like "Dec 22, 2026". */
  date: string
  incidents: StatusIncidentNote[]
}

export interface Status01Labels {
  /** The banner when every component is up. */
  operational: string
  /** The banner when the worst is a degraded component. */
  degraded: string
  /** The banner when a component is down. */
  outage: string
  /** How each component is doing, in the group headers and the strips. */
  states: Record<UptimeStatus, string>
  impacts: Record<StatusIncidentImpact, string>
  history: string
  noIncidents: string
}

export interface Status01Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The page heading, like the product name. */
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** When the page last checked, as shown. `null` hides it. */
  updated?: React.ReactNode | null
  groups?: StatusComponentGroup[]
  /** Past incidents, newest day first. */
  history?: StatusHistoryDay[]
  labels?: Partial<Status01Labels>
}

const defaultLabels: Status01Labels = {
  operational: 'All systems operational',
  degraded: 'Degraded performance',
  outage: 'Partial outage',
  states: { up: 'Operational', degraded: 'Degraded', down: 'Outage' },
  impacts: { minor: 'Minor', major: 'Major', maintenance: 'Maintenance' },
  history: 'Past incidents',
  noIncidents: 'No incidents reported.',
}

const DAY = 86_400_000
const END = Date.UTC(2026, 11, 22)

/** 90 days ending on Dec 22, 2026, all up but the days in `marks`, keyed by days ago. */
const strip = (marks: Record<number, [UptimeStatus, string, string]> = {}): UptimeDay[] =>
  Array.from({ length: 90 }, (_, i) => {
    const ago = 89 - i
    const mark = marks[ago]
    return {
      date: new Date(END - ago * DAY).toISOString().slice(0, 10),
      status: mark?.[0] ?? 'up',
      incidents: mark ? [{ title: mark[1], time: mark[2] }] : undefined,
    }
  })

const defaultGroups: StatusComponentGroup[] = [
  {
    name: 'Core',
    services: [
      {
        name: 'API',
        days: strip({
          4: ['down', 'API outage in us-east', '09:12 UTC'],
          41: ['degraded', 'Slow responses on search', '17:40 UTC'],
        }),
      },
      {
        name: 'Dashboard',
        days: strip({ 4: ['degraded', 'Dashboard slow to load', '09:15 UTC'] }),
      },
      {
        name: 'Webhooks',
        days: strip({ 0: ['degraded', 'Webhook deliveries delayed', '14:02 UTC'] }),
      },
    ],
  },
  {
    name: 'Infrastructure',
    services: [
      { name: 'Database', days: strip({ 3: ['degraded', 'Scheduled maintenance', '02:00 UTC'] }) },
      { name: 'CDN', days: strip() },
      { name: 'Background jobs', days: strip({ 63: ['down', 'Job queue stalled', '22:31 UTC'] }) },
    ],
  },
]

const defaultHistory: StatusHistoryDay[] = [
  {
    date: 'Dec 22, 2026',
    incidents: [
      {
        title: 'Webhook deliveries delayed',
        impact: 'minor',
        time: '14:02 UTC',
        summary: 'A fix is out and deliveries are catching up. We are watching the queue.',
      },
    ],
  },
  { date: 'Dec 21, 2026', incidents: [] },
  { date: 'Dec 20, 2026', incidents: [] },
  {
    date: 'Dec 19, 2026',
    incidents: [
      {
        title: 'Database maintenance',
        impact: 'maintenance',
        time: '02:00 UTC',
        summary: 'Completed as scheduled. Writes paused for four minutes.',
      },
    ],
  },
  {
    date: 'Dec 18, 2026',
    incidents: [
      {
        title: 'API outage in us-east',
        impact: 'major',
        time: '09:12 UTC',
        summary: 'A bad config push took the API down for 23 minutes. We rolled it back.',
      },
    ],
  },
]

const RANK: Record<UptimeStatus, number> = { up: 0, degraded: 1, down: 2 }
const DOT: Record<UptimeStatus, string> = {
  up: 'bg-emerald-500',
  degraded: 'bg-amber-400',
  down: 'bg-red-500',
}
const IMPACT: Record<StatusIncidentImpact, string> = {
  minor: 'text-amber-600 dark:text-amber-400',
  major: 'text-red-600 dark:text-red-400',
  maintenance: 'text-sky-600 dark:text-sky-400',
}

/** The worst of how the services are doing today. */
const worst = (services: UptimeService[]) =>
  services.reduce<UptimeStatus>((acc, s) => {
    const now = s.days[s.days.length - 1]?.status ?? 'up'
    return RANK[now] > RANK[acc] ? now : acc
  }, 'up')

/**
 * A public status page: a banner that sums up how everything is doing, the components in
 * groups that open and close, each with 90 days of uptime bars (press a day for its log), and
 * the past incidents day by day. How a component is doing now is the last day of its strip.
 */
function Status01({
  title = 'Acme status',
  description = 'Live and past status of every Acme service.',
  updated = 'Updated 2 minutes ago',
  groups = defaultGroups,
  history = defaultHistory,
  labels: labelsProp,
  className,
  ...props
}: Status01Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const historyId = React.useId()
  const overall = worst(groups.flatMap((g) => g.services))
  const Icon = { up: CheckCircle2Icon, degraded: AlertTriangleIcon, down: XCircleIcon }[overall]

  return (
    <section
      data-slot="block-status-01"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-10 px-6 py-12 @3xl:py-16">
        <header>
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description && <p className="mt-2 text-muted-foreground">{description}</p>}
        </header>

        <div
          data-status={overall}
          className={cn(
            'flex flex-col gap-1 rounded-xl px-5 py-4 text-white @md:flex-row @md:items-center @md:justify-between',
            { up: 'bg-emerald-600', degraded: 'bg-amber-600', down: 'bg-red-600' }[overall],
          )}
        >
          <p className="flex items-center gap-2 font-semibold text-lg">
            <Icon aria-hidden className="size-5 shrink-0" />
            {{ up: labels.operational, degraded: labels.degraded, down: labels.outage }[overall]}
          </p>
          {updated && <p className="text-sm text-white/85">{updated}</p>}
        </div>

        <Accordion
          type="multiple"
          defaultValue={groups.map((g) => g.name)}
          className="rounded-xl border px-5"
        >
          {groups.map((group) => {
            const status = worst(group.services)
            return (
              <AccordionItem key={group.name} value={group.name}>
                <AccordionTrigger className="items-center hover:no-underline">
                  <span className="flex flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <span className="text-base">{group.name}</span>
                    <span className="flex items-center gap-2 font-normal text-muted-foreground">
                      <span aria-hidden className={cn('size-2 rounded-full', DOT[status])} />
                      {labels.states[status]}
                    </span>
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  <UptimeCard
                    services={group.services}
                    labels={labels.states}
                    className="max-w-none rounded-none border-0 bg-transparent p-0"
                  />
                </AccordionContent>
              </AccordionItem>
            )
          })}
        </Accordion>

        <section aria-labelledby={historyId}>
          <h3 id={historyId} className="mb-4 font-semibold text-xl tracking-tight">
            {labels.history}
          </h3>
          <ol className="flex flex-col">
            {history.map((day) => (
              <li key={day.date} className="border-b py-4 first:pt-0 last:border-b-0">
                <h4 className="mb-2 font-medium">{day.date}</h4>
                {day.incidents.length ? (
                  <ul className="flex flex-col gap-3">
                    {day.incidents.map((incident) => (
                      <li key={`${incident.time}${incident.title}`} className="text-sm">
                        <p className="flex flex-wrap items-baseline gap-x-2">
                          <span
                            className={cn(
                              'font-medium',
                              incident.impact && IMPACT[incident.impact],
                            )}
                          >
                            {incident.title}
                          </span>
                          {incident.impact && (
                            <span className="text-muted-foreground text-xs">
                              {labels.impacts[incident.impact]}
                            </span>
                          )}
                          {incident.time && (
                            <span className="text-muted-foreground text-xs tabular-nums">
                              {incident.time}
                            </span>
                          )}
                        </p>
                        {incident.summary && (
                          <p className="mt-1 text-muted-foreground">{incident.summary}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground text-sm">{labels.noIncidents}</p>
                )}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </section>
  )
}

export { Status01 }

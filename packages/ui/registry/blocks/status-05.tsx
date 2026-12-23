'use client'

import { AlertTriangleIcon, ArrowUpRightIcon, XIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

export type WidgetStatus = 'operational' | 'degraded' | 'outage' | 'maintenance'

export interface WidgetComponent {
  name: string
  status: WidgetStatus
}

export interface WidgetIncident {
  title: string
  /** One short line under the title. */
  body?: string
  /** Where "View incident" goes. */
  href: string
  impact?: 'minor' | 'major'
}

export interface Status05Labels {
  /** On the pill, by the worst status. */
  summary: Record<WidgetStatus, string>
  states: Record<WidgetStatus, string>
  components: string
  viewIncident: string
  statusPage: string
  dismiss: string
  /** Read before the banner. */
  incident: string
}

export interface Status05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The app name in the mock window. */
  appName?: string
  components?: WidgetComponent[]
  /** The banner at the top. `null` shows none. */
  incident?: WidgetIncident | null
  /** The full status page, linked from the pill's list. */
  statusUrl?: string
  /** Called when the banner is closed, to remember it. */
  onDismiss?: () => void
  labels?: Partial<Status05Labels>
}

const defaultLabels: Status05Labels = {
  summary: {
    operational: 'All systems normal',
    degraded: 'Degraded performance',
    outage: 'Partial outage',
    maintenance: 'Under maintenance',
  },
  states: {
    operational: 'Operational',
    degraded: 'Degraded',
    outage: 'Outage',
    maintenance: 'Maintenance',
  },
  components: 'Service status',
  viewIncident: 'View incident',
  statusPage: 'Open status page',
  dismiss: 'Dismiss',
  incident: 'Incident',
}

const defaultComponents: WidgetComponent[] = [
  { name: 'Editor', status: 'operational' },
  { name: 'Sync', status: 'degraded' },
  { name: 'File uploads', status: 'operational' },
  { name: 'Exports', status: 'maintenance' },
  { name: 'Sign in', status: 'operational' },
]

const defaultIncident: WidgetIncident = {
  title: 'Sync is slower than usual',
  body: 'Changes may take a minute to reach other devices. Nothing is lost.',
  href: '#incident',
  impact: 'minor',
}

const RANK: Record<WidgetStatus, number> = {
  operational: 0,
  maintenance: 1,
  degraded: 2,
  outage: 3,
}
const DOT: Record<WidgetStatus, string> = {
  operational: 'bg-emerald-500',
  degraded: 'bg-amber-400',
  outage: 'bg-red-500',
  maintenance: 'bg-sky-500',
}

/**
 * Status where people already are, inside the product: a toast-like banner for an incident
 * that can be closed, and a pill in the footer that sums up every service and opens their
 * list with a link to the full status page. Shown in a mock app window.
 */
function Status05({
  appName = 'Acme Docs',
  components = defaultComponents,
  incident = defaultIncident,
  statusUrl = '#status',
  onDismiss,
  labels: labelsProp,
  className,
  ...props
}: Status05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const [dismissed, setDismissed] = React.useState(false)
  const pill = React.useRef<HTMLButtonElement>(null)
  const worst = components.reduce<WidgetStatus>(
    (acc, c) => (RANK[c.status] > RANK[acc] ? c.status : acc),
    'operational',
  )

  return (
    <section
      data-slot="block-status-05"
      aria-label={appName}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-6 py-12">
        <div className="flex min-h-[26rem] flex-col overflow-hidden rounded-2xl border bg-background shadow-sm">
          <div className="flex items-center gap-2 border-b px-4 py-3">
            <span aria-hidden className="flex gap-1.5">
              <span className="size-2.5 rounded-full bg-muted-foreground/30" />
              <span className="size-2.5 rounded-full bg-muted-foreground/30" />
              <span className="size-2.5 rounded-full bg-muted-foreground/30" />
            </span>
            <span className="ml-2 font-medium text-sm">{appName}</span>
          </div>

          <div className="relative flex-1 p-4">
            {incident && !dismissed && (
              <div
                role="status"
                className={cn(
                  'relative mb-4 flex gap-3 rounded-xl border bg-card p-3 pr-12 shadow-lg duration-(--duration-slow,300ms) animate-in fade-in-0 slide-in-from-top-2 motion-reduce:animate-none @xl:absolute @xl:top-4 @xl:right-4 @xl:z-10 @xl:mb-0 @xl:w-96',
                  incident.impact === 'major' ? 'border-red-500/40' : 'border-amber-500/40',
                )}
              >
                <AlertTriangleIcon
                  aria-hidden
                  className={cn(
                    'mt-0.5 size-4 shrink-0',
                    incident.impact === 'major' ? 'text-red-500' : 'text-amber-500',
                  )}
                />
                <div className="min-w-0 text-sm">
                  <p className="font-medium">
                    <span className="sr-only">{labels.incident}: </span>
                    {incident.title}
                  </p>
                  {incident.body && <p className="mt-0.5 text-muted-foreground">{incident.body}</p>}
                  <a
                    href={incident.href}
                    className="mt-1.5 inline-flex items-center gap-1 font-medium underline-offset-4 hover:underline"
                  >
                    {labels.viewIncident}
                    <ArrowUpRightIcon aria-hidden className="size-3.5" />
                  </a>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={labels.dismiss}
                  onClick={() => {
                    setDismissed(true)
                    onDismiss?.()
                    // The banner goes away under the focus; the pill still tells the story.
                    pill.current?.focus()
                  }}
                  className="absolute top-1.5 right-1.5 size-8"
                >
                  <XIcon />
                </Button>
              </div>
            )}
            {/* A placeholder for the product itself. */}
            <div aria-hidden className="flex max-w-xl flex-col gap-3">
              <div className="h-6 w-2/3 rounded-md bg-muted" />
              <div className="h-3 w-full rounded bg-muted/70" />
              <div className="h-3 w-11/12 rounded bg-muted/70" />
              <div className="h-3 w-4/5 rounded bg-muted/70" />
              <div className="mt-4 h-3 w-full rounded bg-muted/70" />
              <div className="h-3 w-3/4 rounded bg-muted/70" />
            </div>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2 text-muted-foreground text-xs">
            <span>© 2026 {appName}</span>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  ref={pill}
                  variant="outline"
                  size="sm"
                  className="h-7 rounded-full px-2.5 font-normal text-xs"
                >
                  <span aria-hidden className="relative flex size-2">
                    {worst !== 'operational' && (
                      <span
                        className={cn(
                          'absolute inset-0 animate-ping rounded-full opacity-60 motion-reduce:hidden',
                          DOT[worst],
                        )}
                      />
                    )}
                    <span className={cn('relative size-2 rounded-full', DOT[worst])} />
                  </span>
                  {labels.summary[worst]}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" side="top" className="w-64 p-0">
                <p className="border-b px-3 py-2 font-medium text-sm">{labels.components}</p>
                <ul className="flex flex-col py-1 text-sm">
                  {components.map((component) => (
                    <li
                      key={component.name}
                      className="flex items-center justify-between gap-3 px-3 py-1.5"
                    >
                      <span>{component.name}</span>
                      <span className="flex items-center gap-1.5 text-muted-foreground text-xs">
                        <span
                          aria-hidden
                          className={cn('size-2 rounded-full', DOT[component.status])}
                        />
                        {labels.states[component.status]}
                      </span>
                    </li>
                  ))}
                </ul>
                {incident && (
                  <a
                    href={incident.href}
                    className="block border-t px-3 py-2 text-sm hover:bg-accent"
                  >
                    <span className="block font-medium">{incident.title}</span>
                    <span className="text-muted-foreground text-xs">{labels.viewIncident}</span>
                  </a>
                )}
                <a
                  href={statusUrl}
                  className="flex items-center justify-between border-t px-3 py-2 font-medium text-sm hover:bg-accent"
                >
                  {labels.statusPage}
                  <ArrowUpRightIcon aria-hidden className="size-4" />
                </a>
              </PopoverContent>
            </Popover>
          </footer>
        </div>
      </div>
    </section>
  )
}

export { Status05 }

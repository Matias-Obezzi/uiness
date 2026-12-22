'use client'

import { GripVerticalIcon, RotateCcwIcon, Settings2Icon } from 'lucide-react'
import * as React from 'react'
import { AreaChart } from '@/components/ui/area-chart'
import { Button } from '@/components/ui/button'
import { DonutChart, type DonutChartDatum } from '@/components/ui/donut-chart'
import { FunnelChart, type FunnelChartDatum } from '@/components/ui/funnel-chart'
import { Globe, type GlobeMarker } from '@/components/ui/globe'
import { Odometer } from '@/components/ui/odometer'
import { ReorderableGrid, ReorderableGridItem } from '@/components/ui/reorderable-grid'
import {
  SankeyChart,
  type SankeyChartLink,
  type SankeyChartNode,
} from '@/components/ui/sankey-chart'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { Switch } from '@/components/ui/switch'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export type WidgetId = 'live' | 'traffic' | 'pages' | 'sources' | 'devices' | 'funnel'
export type WidgetSize = 'small' | 'wide'

export interface WidgetLayout {
  id: WidgetId
  size: WidgetSize
  hidden?: boolean
}

export interface TrafficDay {
  /** ISO date. */
  date: string
  organic: number
  direct: number
  referral: number
}

export interface TopPage {
  path: string
  views: number
}

export interface Dashboard05Labels {
  customize: string
  done: string
  reset: string
  /** Shown above the grid while customizing. */
  hint: string
  widgets: Record<WidgetId, string>
  /** `{widget}` is replaced. */
  size: string
  sizes: Record<WidgetSize, string>
  liveVisitors: string
  globe: string
  organic: string
  direct: string
  referral: string
  views: string
  devices: string
}

export interface Dashboard05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** The widgets in order, with their size and whether they are hidden. Missing ones are added hidden. */
  defaultLayout?: WidgetLayout[]
  /** Called with the whole layout after every change, to save it. */
  onLayoutChange?: (layout: WidgetLayout[]) => void
  /** Visitors on the site when the block mounts; the count drifts from there. */
  visitors?: number
  /** Where they are, on the globe. */
  markers?: GlobeMarker[]
  /** Oldest first. */
  traffic?: TrafficDay[]
  /** Most viewed first. */
  pages?: TopPage[]
  devices?: DonutChartDatum[]
  funnel?: FunnelChartDatum[]
  /** Where visits come from and where they land. */
  flows?: { nodes: SankeyChartNode[]; links: SankeyChartLink[] }
  locale?: string
  labels?: Partial<Dashboard05Labels>
}

const defaultLabels: Dashboard05Labels = {
  customize: 'Customize',
  done: 'Done',
  reset: 'Reset layout',
  hint: 'Drag widgets to reorder them, or focus one, press Space, move it with the arrow keys and press Space again.',
  widgets: {
    live: 'Right now',
    traffic: 'Traffic',
    pages: 'Top pages',
    sources: 'Sources to pages',
    devices: 'Devices',
    funnel: 'Signup funnel',
  },
  size: 'Size of {widget}',
  sizes: { small: 'Small', wide: 'Wide' },
  liveVisitors: 'visitors on the site',
  globe: 'A globe marking where visitors are right now',
  organic: 'Organic',
  direct: 'Direct',
  referral: 'Referral',
  views: 'views',
  devices: 'Visits',
}

const ALL: WidgetId[] = ['traffic', 'live', 'pages', 'sources', 'devices', 'funnel']

const defaultLayout: WidgetLayout[] = [
  { id: 'traffic', size: 'wide' },
  { id: 'live', size: 'small' },
  { id: 'pages', size: 'small' },
  { id: 'sources', size: 'wide' },
  { id: 'devices', size: 'small' },
  { id: 'funnel', size: 'small' },
]

const defaultMarkers: GlobeMarker[] = [
  { lat: 40.7, lng: -74 },
  { lat: 51.5, lng: -0.1 },
  { lat: -34.6, lng: -58.4 },
  { lat: 35.7, lng: 139.7 },
  { lat: 19.4, lng: -99.1 },
  { lat: 52.5, lng: 13.4 },
  { lat: -33.9, lng: 151.2 },
  { lat: 1.35, lng: 103.8 },
]

// Two weeks on a weekly wave, made from a formula so the server and the browser agree.
const defaultTraffic: TrafficDay[] = Array.from({ length: 14 }, (_, i) => {
  const wave = Math.sin((i * 2 * Math.PI) / 7)
  return {
    date: new Date(Date.UTC(2026, 11, 8 + i)).toISOString().slice(0, 10),
    organic: Math.round(4200 + 60 * i + 900 * wave),
    direct: Math.round(2100 + 20 * i + 400 * wave),
    referral: Math.round(900 + 35 * i + 200 * Math.cos(i)),
  }
})

const defaultPages: TopPage[] = [
  { path: '/', views: 18420 },
  { path: '/pricing', views: 9310 },
  { path: '/docs/getting-started', views: 7215 },
  { path: '/blog/winter-release', views: 4980 },
  { path: '/changelog', views: 2140 },
]

const defaultDevices: DonutChartDatum[] = [
  { key: 'mobile', label: 'Mobile', value: 14380 },
  { key: 'desktop', label: 'Desktop', value: 8920 },
  { key: 'tablet', label: 'Tablet', value: 1500 },
]

const defaultFunnel: FunnelChartDatum[] = [
  { key: 'visit', label: 'Visited', value: 24800 },
  { key: 'pricing', label: 'Saw pricing', value: 9300 },
  { key: 'signup', label: 'Signed up', value: 2150 },
  { key: 'active', label: 'Activated', value: 1240 },
]

const defaultFlows = {
  nodes: [
    { key: 'search', label: 'Search' },
    { key: 'social', label: 'Social' },
    { key: 'email', label: 'Email' },
    { key: 'home', label: 'Home' },
    { key: 'pricing', label: 'Pricing' },
    { key: 'docs', label: 'Docs' },
  ],
  links: [
    { source: 'search', target: 'home', value: 5200 },
    { source: 'search', target: 'docs', value: 4100 },
    { source: 'social', target: 'home', value: 2600 },
    { source: 'social', target: 'pricing', value: 900 },
    { source: 'email', target: 'pricing', value: 1800 },
    { source: 'email', target: 'docs', value: 600 },
  ],
}

/** The saved layout with any widget it lacks added at the end, hidden. */
const complete = (layout: WidgetLayout[]) => [
  ...layout.filter((w) => ALL.includes(w.id)),
  ...ALL.filter((id) => !layout.some((w) => w.id === id)).map(
    (id): WidgetLayout => ({ id, size: 'small', hidden: true }),
  ),
]

/**
 * An analytics home the reader arranges: live visitors on a globe, traffic by source, top
 * pages, where visits flow, devices and the signup funnel. Customize turns the cards into tiles
 * that drag (or move with Space and the arrow keys) into a new order, and opens a list to show,
 * hide or widen each one; every change goes to `onLayoutChange`, to save. While customizing,
 * the cards are previews only, so nothing inside them steals the drag or the focus. One column
 * when narrow, then two, then three; a wide card takes two.
 */
function Dashboard05({
  title = 'Analytics',
  description = 'Make this page yours.',
  defaultLayout: initialLayout = defaultLayout,
  onLayoutChange,
  visitors = 342,
  markers = defaultMarkers,
  traffic = defaultTraffic,
  pages = defaultPages,
  devices = defaultDevices,
  funnel = defaultFunnel,
  flows = defaultFlows,
  locale = 'en-US',
  labels: labelsProp,
  className,
  ...props
}: Dashboard05Props) {
  const labels = {
    ...defaultLabels,
    ...labelsProp,
    widgets: { ...defaultLabels.widgets, ...labelsProp?.widgets },
    sizes: { ...defaultLabels.sizes, ...labelsProp?.sizes },
  }
  const headingId = React.useId()
  const panelId = React.useId()
  const [layout, setLayout] = React.useState(() => complete(initialLayout))
  const [editing, setEditing] = React.useState(false)
  const reduced = useReducedMotion()
  const [live, setLive] = React.useState(visitors)

  React.useEffect(() => {
    if (reduced) return
    const id = setInterval(
      () => setLive((n) => Math.max(0, n + Math.round(Math.random() * 14) - 6)),
      2500,
    )
    return () => clearInterval(id)
  }, [reduced])

  const update = (next: WidgetLayout[]) => {
    setLayout(next)
    onLayoutChange?.(next)
  }
  const change = (id: WidgetId, patch: Partial<WidgetLayout>) =>
    update(layout.map((w) => (w.id === id ? { ...w, ...patch } : w)))

  const visible = layout.filter((w) => !w.hidden)
  const sizeOf = new Map(layout.map((w) => [w.id, w.size]))
  const span = (id: WidgetId) => sizeOf.get(id) === 'wide' && '@xl:col-span-2'
  const format = new Intl.NumberFormat(locale)
  const topViews = pages[0]?.views ?? 1

  const body = (id: WidgetId) => {
    switch (id) {
      case 'live':
        return (
          <div className="relative">
            <Globe
              markers={markers.map((m) => ({ color: 'var(--primary)', size: 3, ...m }))}
              aria-label={labels.globe}
              className="mx-auto max-w-64 text-muted-foreground"
            />
            <p className="absolute bottom-0 left-0 flex flex-col">
              <Odometer value={live} locale={locale} className="font-semibold text-3xl" />
              <span className="text-muted-foreground text-sm">{labels.liveVisitors}</span>
            </p>
          </div>
        )
      case 'traffic':
        return (
          <AreaChart
            stacked
            data={traffic as unknown as Record<string, unknown>[]}
            x="date"
            series={[
              { key: 'organic', label: labels.organic },
              { key: 'direct', label: labels.direct },
              { key: 'referral', label: labels.referral },
            ]}
            locale={locale}
            height={220}
          />
        )
      case 'pages':
        return (
          <ol className="flex flex-col gap-2">
            {pages.map((page) => (
              <li
                key={page.path}
                className="relative overflow-hidden rounded-md px-2 py-1.5 text-sm"
              >
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0 rounded-md bg-primary/10"
                  style={{ width: `${(page.views / topViews) * 100}%` }}
                />
                <span className="relative flex justify-between gap-3">
                  <span className="truncate font-mono text-xs leading-5">{page.path}</span>
                  <span className="shrink-0 tabular-nums">
                    {format.format(page.views)}
                    <span className="sr-only"> {labels.views}</span>
                  </span>
                </span>
              </li>
            ))}
          </ol>
        )
      case 'sources':
        return <SankeyChart nodes={flows.nodes} links={flows.links} locale={locale} height={220} />
      case 'devices':
        return (
          <DonutChart
            data={devices}
            locale={locale}
            label={labels.devices}
            size={150}
            className="justify-center"
          />
        )
      case 'funnel':
        return <FunnelChart data={funnel} locale={locale} />
    }
  }

  return (
    <section
      data-slot="block-dashboard-05"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 @xl:px-6">
        <header className="mb-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id={headingId} className="text-heading">
              {title}
            </h2>
            {description && <p className="mt-1 text-muted-foreground text-sm">{description}</p>}
          </div>
          <Button
            variant={editing ? 'default' : 'outline'}
            size="sm"
            aria-expanded={editing}
            aria-controls={editing ? panelId : undefined}
            onClick={() => setEditing(!editing)}
          >
            <Settings2Icon />
            {editing ? labels.done : labels.customize}
          </Button>
        </header>

        {editing && (
          <div id={panelId} className="flex flex-col gap-3 rounded-xl border border-dashed p-4">
            <p className="text-muted-foreground text-sm">{labels.hint}</p>
            <ul className="grid gap-x-6 gap-y-2 @2xl:grid-cols-2">
              {layout.map((w) => (
                <li key={w.id} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-3 text-sm">
                    <Switch
                      id={`${panelId}-${w.id}`}
                      checked={!w.hidden}
                      onCheckedChange={(on) => change(w.id, { hidden: !on })}
                    />
                    <label htmlFor={`${panelId}-${w.id}`}>{labels.widgets[w.id]}</label>
                  </span>
                  <SegmentedControl
                    size="sm"
                    aria-label={labels.size.replace('{widget}', labels.widgets[w.id])}
                    value={w.size}
                    onValueChange={(size) => change(w.id, { size: size as WidgetSize })}
                    disabled={w.hidden}
                  >
                    {(['small', 'wide'] as const).map((size) => (
                      <SegmentedControlItem key={size} value={size}>
                        {labels.sizes[size]}
                      </SegmentedControlItem>
                    ))}
                  </SegmentedControl>
                </li>
              ))}
            </ul>
            <Button
              variant="ghost"
              size="sm"
              className="self-start"
              onClick={() => update(complete(initialLayout))}
            >
              <RotateCcwIcon />
              {labels.reset}
            </Button>
          </div>
        )}

        {editing ? (
          <ReorderableGrid
            items={visible.map((w) => w.id)}
            onReorder={(ids) => {
              const order = ids as WidgetId[]
              // Hidden widgets keep their place after the visible ones.
              update([
                ...order.flatMap((id) => layout.find((w) => w.id === id) ?? []),
                ...layout.filter((w) => w.hidden),
              ])
            }}
            // shortcut: the up and down keys step by three tiles whatever the width; left and right always step by one.
            columns={3}
            className="grid-cols-1 gap-4 @xl:grid-cols-2 @4xl:grid-cols-3"
            style={{ gridTemplateColumns: undefined }}
            overlay={(id) => (
              <div className="flex items-center gap-2 rounded-xl border bg-card p-4 font-medium text-sm">
                <GripVerticalIcon aria-hidden className="size-4 text-muted-foreground" />
                {labels.widgets[id as WidgetId]}
              </div>
            )}
          >
            {(id) => (
              <ReorderableGridItem
                key={id}
                id={id}
                aria-label={labels.widgets[id as WidgetId]}
                className={cn(
                  'aspect-auto items-stretch justify-start gap-0 overflow-hidden rounded-xl bg-card p-0 text-left',
                  span(id as WidgetId),
                )}
              >
                <span className="flex items-center gap-2 border-b px-4 py-3 font-medium">
                  <GripVerticalIcon aria-hidden className="size-4 text-muted-foreground" />
                  <span className="flex-1">{labels.widgets[id as WidgetId]}</span>
                  <span className="font-normal text-muted-foreground text-xs">
                    {labels.sizes[sizeOf.get(id as WidgetId) ?? 'small']}
                  </span>
                </span>
                <div
                  inert
                  aria-hidden
                  className="pointer-events-none max-h-56 overflow-hidden p-4 opacity-60 [mask-image:linear-gradient(black_60%,transparent)]"
                >
                  {body(id as WidgetId)}
                </div>
              </ReorderableGridItem>
            )}
          </ReorderableGrid>
        ) : (
          <div className="grid grid-cols-1 gap-4 @xl:grid-cols-2 @4xl:grid-cols-3">
            {visible.map((w) => (
              <article
                key={w.id}
                aria-label={labels.widgets[w.id]}
                className={cn('min-w-0 rounded-xl border bg-card p-4', span(w.id))}
              >
                <h3 className="mb-3 font-medium">{labels.widgets[w.id]}</h3>
                {body(w.id)}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export { Dashboard05 }
